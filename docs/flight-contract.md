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
| `site/v2/flight/displays.js` | PFD, MFD (canvas, engine strip pages ENGINE/LEAN/SYSTEM; its page area by `mfd_av.js`), GI 275, the three mechanical standby dials, compass, AoA: canvas 2D | browser (Node tests with a fake canvas) |
| `site/v2/flight/draw2d.js` | the shared canvas kit of the displays: colours, primitives, panels, the FMS cursor field, the softkey strip (step B3) | Node + browser |
| `site/v2/flight/pfd_av.js` | the PFD overlays that read `view.av`: top bar, AFCS box, HSI, boxes, windows, inset map, boot screen (step B3) | Node + browser |
| `site/v2/flight/mfd_av.js` | the MFD page area that reads `view.av`: title, page group indicator, navigation map, traffic/terrain, WPT, AUX, NRST, FPL and catalog pages, power-up and checklist pages, windows, menus, notices (step B4) | Node + browser |
| `site/v2/flight/layout.js` | panel units → cockpit metres (five faces), the frames of the displays, camera presets | Node + browser |
| `site/v2/flight/panelpaint.js` | the static paint of the panel: plates, seams, screws, frames, labels, packed into two canvases (see «The panel as the manual shows it») | Node + browser |
| `site/v2/flight/cockpit3d.js` | the three.js cockpit: panel faces, instanced controls, yokes, pedals, screens, highlight | browser |
| `site/v2/flight/lights.js` | `lightLevels(sw, out, {minV, dispAuto})`: how bright the cockpit's own lights are (panel, pedestal, standby instruments, chart light, displays) from their dimmers, switches and breaker feeds; pure | Node + browser |
| `site/v2/flight/nose3d.js`, `nose_prop.js`, `nose_data.js` | the aircraft itself seen from the seat (cowling, propeller, high wing, struts, main wheels), cut out of the site's own model by `tools/flight/mk_nose.mjs` | browser (`nose_prop.js` pure) |
| `site/v2/flight/glaretop.js`, `compass3d.js` | what stands on the glareshield: the places (pure, layout.js takes the frames from here) and the solids of the compass and the angle of attack indicator | Node + browser |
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
sys.step(dt, env) // dt seconds (the 1/120 s fixed step); env = { tas_ms, rho, oat_c, onGround, alt_ft, gearLoad, ... } (Phase 4 adds more;
                  // it must add impact_g, the longitudinal deceleration in g of a crash or hard landing: the ELT's AUTO reads
                  // it, and nothing in the page gives it today, so AUTO starts only in the Node tests and check (review B6-B R6))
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
`default`, `art` (the 3D shape kind), `at` = `[cx, cy, w, h]` in panel units (u 800 = the aircraft's middle, v 0 = the
panel's top; the panel's face runs past u 0 and 1600, to the cabin's walls), `camera` (preset),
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
  at `mfd`) and a breaker that reaches the pedestal (`ck.pedestal_u`): three rows left of the wheel's column and three right of it, 38.8 apart.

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
Since step B3 the PFD and MFD draw the avionics from `view.av` (= `sys.out.av`): the top bar from `av.radio`, the AFCS box from
`av.ap`, the HSI from `av.nav` and `av.pfd` (see "Step B3" below). A view without `av` (systems without avionics, old tests) goes
through `pfd_av.js` `avView`, which builds the same shape from `view.radio` (`com_active`/`com_stby`/`nav_active`/`nav_stby` pairs or
the single radio), `view.ap` and `view.nav`; `radioPairs` is gone.
`air.ias_kt` and `sb.ias_kt` are indicated airspeeds: `modes.js` `indicatedAirspeed(P, kcas, { flapsDeg, altStatic, pitotBlocked })`
(the calibration of the static source in use, `sys.out.alt_static`; 0 with `sys.out.fail.pitot_blocked`), one function for the explore
view and the simulation mode. On the ramp `env.alt_ft` is the pressure altitude of the home airport of `data/world.json` (its `elev_ft`,
with its `qnh_inhg` when the world gives one, else the standard setting `av.std_baro_inhg`) and `rho`/`oat_c` are ISA there, so the
altimeters set to that setting read the field elevation.
`createDisplays({ P, variant, airport, world, canvas })` → `{ pfd, mfd, gi275, standby, tick(nowMs, view) → { pfd, mfd, gi275, standby } }` (each a canvas;
`tick` says which ones it redrew so the 3D textures upload only then). The PFD is redrawn at most 15 times a second, the MFD at most
10, never both in one call; static parts (bezel-free backgrounds, scales, labels) are drawn once to an offscreen canvas and copied.
An unpowered display is black. Airspeed tape colours from `arc.white/green/yellow/red_low` and the red line `spd.vne`.
`power.adc` / `power.ahrs` are `sys.out.pwr.adc/ahrs` (false only when both ADC AHRS breakers are out, ق25). Without the air data
computer the PFD (and the MFD in reversion) draws a red X over the airspeed, altitude and vertical speed indications and dashes
for TAS and OAT (IM 3-19); without the attitude/heading unit a red X over the attitude indicator and the HSI, whose heading box
shows dashes while the selected heading and course stay (IM 3-20). The vertical speed and OAT going with the ADC is ours (they
come from the same computer); the IM names only airspeed and altitude. Checked in `tests/flight_cockpit_test.js` (red pixels).

## Coordinates
- Cockpit frame (metres, three.js): +x to the pilot's right, +y up, +z towards the pilot (out of the panel). Panel point (u, v) in
  panel units: `x = (u - 800) * s`, `y = top - v * s`, `z = 0` on the upper face; `s = P.v("ck.scale")`. The faces under it (the lower
  plates, the pedestal, the fuel selector's face) lean towards the pilot; `layout.js` owns that mapping (`toCockpit(u, v)`).
- World frame (Phase 5): x east, y up, z south; heading clockwise from north. The aircraft stays near the origin and the world moves.

### The panel as the manual shows it (phase 2 of the cockpit)
The places are measured on the photograph of IM 172S NAV III Figure 7-2 (p. 7-13, PDF 207; the words p. 7-9 to 7-12, PDF 203 to 206), at 2.4 panel
units a pixel of it at 150 dpi; the scale (`ck.scale`) was checked against the bezels and the cabin's width at the window line (Figure 6-6). Every
`ck.*` row that comes from the picture says so and is `verified: false`. What is still open: `TODO-VERIFY.md` «المرحلة 2 من القمرة».
- **Faces** (`L.faces`, built by `cockpit3d.js`): `upper` (v < `ck.lower_bend[0]`, upright), `band` (the lower plates, leaning by `ck.lower_bend[1]`°, down
  to `ck.panel_bottom_v`; the parking brake hangs under it in the same plane), `ped` (the pedestal, `ck.pedestal_u` wide, `ck.pedestal_deg`), `foot`
  (the fuel selector's face, `ck.pedestal_foot`). `toCockpit(u, v)` → `{ p, n, up, right, k, region }`.
- **Outline**: `L.cabin.outline` = `[[x, y], …]` of the right half (`ck.panel_outline`): the round shoulders under the hood. The face itself goes on to the
  walls and is painted near black outside the outline. `L.cabin.pedSide` = the pedestal's outline from the side,
  `[[z, y], …]`, for the cabin's walls of it.
- **Paint** (`panelpaint.js`): one drawing in panel units, painted into the cells of two square canvases (`L.paint(quality)`: 2048 px on `high`, 1024 on
  `low`; `L.repaint()` after a change of variant or once the font has loaded). `L.uvRect(c)`, `L.uvAt(cell, u, v)` give the meshes their piece of it.
  Plates, seams, screws, frames, labels and placards are lists at the top of the file; only Latin letters, the manual's label words, no maker's name.
- **2023+**: the plate of the three round standby instruments is blank there; the electronic standby display stands at the right of the MFD until an official
  picture of that panel is found.
- **Views split by plates** (`camera.js`): a cut never goes through a `group` or between the two halves of one switch; when one cut gains nothing the
  other axis is tried, and two cuts ahead. The breakers are one group on two plates (`L.plateOf`), and in their own view each counts by itself, so a phone
  held upright shows one plate at a time, every name readable and every breaker with its own button. `zoomSets`: a wheel brings the keys that belong to a group; the chart light's knob only when it is asked for.
- **PFD time window** (`pfd_av.js` `drawTimeBox`, `av.pfd.time = { shown, t_s }`): right of the transponder, `TIME hh:mm:ss`, the simulator's clock (the aircraft
  shows GPS time, IM 7-62); gone in an unusual attitude with the other boxes.

## Interaction
- Every operable element has a transparent HTML button over it, at least 44×44 CSS px, `aria-label` = its Arabic name. Where
  neighbours would overlap at the current camera, their group gets one target that opens the bottom sheet with a big button per
  element. Positions are recomputed only when the camera or the viewport changes.
- A tap on a toggle, rotary step or momentary key acts at once and shows the card (name and live state). Knobs, levers, the throttle
  and the mixture open the bottom sheet (big slider or − / + buttons). A press on a control in the scene and a drag moves it (`drag3d.js`, the section «The hand on
  the 3D controls» at the end). `touch-action: none` and
  `setPointerCapture` on the scene; a short click sound (Web Audio, generated) and `navigator.vibrate(10)` where available.
- The element under the finger is lit by its own `emissive` (a highlight copy of its mesh), never by a screen overlay.
- Drag on empty space turns the head around the eye point within limits. Presets, in the order of `cameras` in the data: eye, panel, pfd, mfd,
  switches (STBY BATT, MASTER, AVIONICS, DIMMING, LIGHTS, FUEL PUMP, PITOT HEAT), breakers (the breakers, the magneto switch, the parking brake), pedestal (the throttle, the
  mixture, the flaps, the cabin's heat and air), fuel (the pedestal itself: trim, microphone, jacks, shutoff, selector), and the derived yoke view; a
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
mode(name), hits(), view(), env, card(id) }` (`card(id)` = the element's card as a tap opens it, step B6-A; `view()` = the snapshot handed to the displays this frame, `env` = a copy of the env the loop handed to `sys.step` at its last step, the parked environment on the start screen). Phase 4 (F14) adds `window.__sim` = `sim/hook.js` on the page's loop (see «Phase 4, F13–F14»).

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
traffic, DME (our audio panel has a DME key), GFC 700 AFCS with its keys, GPS (WAAS), the MFD checklist (our lists: structure in
`data/checklists.json`, texts for subscribers, step B6-A), the standby instruments of each variant. Not installed: ADF, datalink weather (FIS/XM/Connext), Stormscope, SVT, TAWS-B,
charts, telephone, COM3. A softkey whose option is not installed is **blank**, exactly as on a unit without that option; pressing a
blank softkey does nothing (that is the real behaviour, not a simplification).
**Closed gap (review of B1+B2, closed in step B6-A):** the MFD's checklist file is built by the page from `data/checklists.json`
(public structure) and the subscriber's texts (`mfd_checklists` of GET /api/cockpit/1), and handed to the avionics as `env.checklists`.
A free explorer has no file, as a real unit without a checklist card: CHKLIST is drawn dim (CRG p104) and the page, reached with the
large FMS knob, says NO CHECKLIST FILE (decision ق62). `wiring.test.mjs` checks both.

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
monitor:{com1, com2, nav1, nav2, dme, mkr}, spkr, pa, iso, play, ident:{nav1, nav2, dme} }, xpdr: { mode, code, prev (the code VFR keeps for its next press, B6-B R13), entry, ident_s, reply },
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

## Step B3: the PFD draws the avionics (track cessna-flight, decisions ق39–ق41)
Files: `site/v2/flight/draw2d.js` (the shared canvas kit: colours `C`, `SOFT` strip geometry, `BLINK_MS`, primitives, `panel`,
`field`, `softkeyStyle`, `drawSoftkeys`), `site/v2/flight/pfd_av.js` (every PFD overlay that reads `view.av`), `displays.js` (layout,
tapes, attitude, MFD map and engine strip, signatures; it calls the two), test `tests/sim/pfd_draw.test.mjs`.

- `createDisplays({ P, variant, airport, world = null, canvas = null })`: `world` = `data/world.json` (the inset map; `main.js` passes
  it), `canvas(w, h)` an optional factory for the canvases (Node tests pass a recording fake; default `document.createElement`).
  `av.terrain_bands_ft` (when `P` has it) colours the inset's terrain.
- **Softkeys** (both strips): `drawSoftkeys(ctx, keys, now)` draws the 12 `{label, on, enabled}` of `av.out.pfd.softkeys` /
  `av.out.mfd.softkeys` in the bottom 32 px (`SOFT.y = 736`). A blank label draws nothing; `on` = grey key, black label; not
  `enabled` = dim label; `WARNING` / `CAUTION` / `ADVISORY` (the ALERTS key, `doAlerts`) blink every `BLINK_MS` between a key filled in
  the level's colour and the coloured label. B4 calls the same helper for the MFD pages. `softkeysBlink(keys)` says whether the strip
  must be redrawn for the blink.
- **Unit phase**: `av.out.pfd/mfd.phase` `"off"` = black, `"boot"` = our own `PFD` / `MFD` `INITIALIZING` screen, `"run"` = the
  display. `av.out.pfd.eis` (engine start, before the MFD runs) draws the engine strip on the PFD like a reversion.
- **Top bar** (`drawTopBar(ctx, V, A)`, PFD and MFD): NAV1/NAV2 at the left (standby, arrow, active in green when it is the CDI
  source, ident), COM1/COM2 at the right (active in green when `audio.mic` is that radio, standby, `TX`/`RX` tag); the cyan tune box
  on `radio.tune.nav/com`; a red X over a radio without power. Centre: with an active GPS leg `from → to` (or `D→to`) in magenta and
  DIS / DTK / TRK; else GS / TRK.
- **AFCS box** (`drawAfcsBar`, from `pfd.afcs`): lateral armed (white) and active (green), AP (`ap_color`) and the AFCS alerts
  (PFT, PTRM, ... in their colours) in the middle, vertical active, its reference (ALT/VS/FLC) and armed. A mode that changed
  (`ap.lat.flash`, `ap.vert.flash`) and the AP after a disconnect (`ap.alert.flash`) blink inverted. FD bars from `pfd.fd`
  (`shown`, `pitch_deg`, `roll_deg`).
- **HSI** (`drawHsiAv`): `pfd.hsi` `"360"` or `"arc"` (±60°, CDI centred on the aircraft). CDI from `nav.cdi`: source label and
  colour (GPS magenta, NAV green), course pointer, deviation bar and dots, TO/FROM, GPS scale (ENR/TERM/APR...), OBS/SUSP. GPS
  without a course (no leg) shows the pointer at `obs.crs` without a deviation bar (the old ramp behaviour). BRG1 (single line) and
  BRG2 (double line) in cyan with their windows (distance, ident, source); DME window; wind window (`pfd.wind` option 1/2/3, NO WIND
  DATA); heading bug; HDG/CRS boxes while `pfd.hdgBox`/`crsBox` time out; glideslope / glidepath on the altitude tape; marker box.
- **Boxes**: transponder (`xpdr`: mode, code, a code typed on the softkeys digit by digit, or the FMS knobs' entry with the pair
  under the knob boxed (`entryPair`), IDNT, reply R; red X when OFF), selected altitude (`pfd.altSel`, blinking while its `alert`
  flashes: inverted cyan, yellow for a deviation), baro (`pfd.baro.text`: IN, HPA or STD) and metres (`pfd.altMeters`), minimums
  (`pfd.minimums`: BARO/TEMP, yellow below, bug on the tape), V-speed tags G/R/X/Y on the speed tape when `pfd.refs.*.on`, VNV
  target, TRAFFIC, OAT (`pfd.oat.shown`).
- **Windows** (`drawWindows`, lower right; `pfd.window.kind`): `dto`, `fpl`, `proc`, `nrst`, `tmr`, `alerts`, `dme_tune`, `hold`,
  `airway`, `tcomp`, the page menu and confirm boxes; the FMS cursor is a cyan box with black text (`field`). Notices
  (`pfd.notice`) in amber.
- **Inset map** (`drawInset`, lower left; in reversion the lower-right slot, under an open window): `world.json` airports, runways,
  VORs, intersections, airways and hills (TOPO / TERRAIN), flight-plan legs (leg `pos`, active leg magenta, direct-to from
  `gps.from_pos` to `gps.active_pos`), traffic, the map pointer; range and DCLTR level from `pfd.inset`; NO GPS POSITION without a GPS.
- **Unusual attitude**: past the UA limits the PFD keeps the attitude, tapes and the red chevrons and drops the inset, windows, HSI
  side windows and HDG/CRS boxes.
- `sim/avionics.js` adds for the drawing: each `fpl.legs[i].pos` (`[x_m, z_m]` or null) and `nav.gps.active_pos`, `from_pos`,
  `from_label`.
- Redraws: the signature of each screen holds the phase, the avionics state that is drawn (`unitSig`) and the blink phase only when
  something blinks, so a still screen is not redrawn; the PFD at most 15 times a second (30 before the cockpit's phase 2).

## Step B4: the MFD draws the avionics (track cessna-flight, decisions ق42–ق46)
Files: `site/v2/flight/mfd_av.js` (new: everything the MFD page area draws of `view.av`), `displays.js` (the MFD canvas:
static layer, top bar, engine strip pages, the painter, softkeys, signature), `pfd_av.js` (shares its window drawing),
test `tests/sim/mfd_draw.test.mjs`. The MFD map that `displays.js` drew itself (`drawMap`, `MAP`) is gone: the painter draws
it. Without a `world` the displays build a one-airport world from `airport` (`worldFromAirport`), so old callers keep their map.

- `createMfdPainter({ world, terrainBands })` → `{ draw(ctx, V, now), sig(V) }`. `draw` paints the page area (x 235..1024,
  y 58..736) of a normal MFD: the page from `av.out.mfd.page.id`, the title, the group indicator, then the windows. `sig`
  is the part of the MFD redraw signature that depends on the page: `av.out.mfd` (phase, page, map, fpl, window, menu,
  confirm, notice, cursor, level, the checklist on its page, the traffic on map pages, user waypoints) and, on map
  pages only, our position quantized to 1.5 map pixels and the heading to 0.5°; altitude, track, VS, GS and the selected
  altitude only when terrain colours or the profile show. A still MFD is not redrawn (at most 10 times a second, never
  in the PFD's tick, as before).
- `MFD_BODY` = `{ x: 235, y: 84, w: 789, h: 652 }` (under the title band), `MFD_PANEL` = the right-hand panel of the WPT,
  NRST, FPL and trip pages (x 700, 316 wide); those pages draw the map in the rest, centred on the waypoint or list
  entry under the cursor, marked by a cyan ring.
- **Frame**: title band `GROUP - NAME` (MAP, WPT, AUX, NRST, FPL; otherwise the page name) moved by `mfd_fms_outer`/`inner`;
  the page group indicator low right (`page.groups`, the current one cyan; one box per page of `page.groupPages`, the
  current one filled); softkeys from `av.out.mfd.softkeys` (`drawSoftkeys`); the FMS cursor as the cyan field of B3.
- **Navigation map** (`nav_map`): `data/world.json` airports (runway layout when the runway is longer than 26 px, else the
  symbol), VORs (DME box), intersections, user waypoints, airways (`map.airways` all/low/high), hills with TOPO (200 ft
  brown steps) and TERRAIN (red/yellow by `av.terrain_bands_ft`), the plan (`fpl.legs[i].pos`, active leg magenta 4 px,
  direct-to from `gps.from_pos`), TIS targets (`mfd.traffic`: TA filled yellow, others a white diamond, ±hundreds of feet,
  track line), the dashed range ring with its label, the range box low left with `DCLTR-n`, the orientation
  (`map.orient`, `map.up_deg`) and a north arrow. Range = `map.range_nm` (joystick, `map.ranges_nm`). Pan
  (`map.pan`, `map.pointer`): crosshair, the map follows it at the edge, a box with the feature under it (ident, name,
  kind), `BRG  DIS` and lat/lon. `map.gpsPos === false`: «NO GPS POSITION», no map (CRG p109). DCLTR (CRG p88-89):
  1 drops hill and airport names and airway names, 2 airways, intersections and user waypoints, 3 keeps only the plan
  (the active leg's label), the traffic and the runway layout of the route's airports (VORs, TOPO and TERRAIN go too). `map.profile`: the vertical profile
  strip under the map (terrain along the track, selected altitude, our VS path, distance ticks).
- **Other MAP pages**: `traffic_map` (heading up, rings `page.traffic.rings_nm`, TRAFFIC MODE OPERATING/STANDBY, TIS NOT
  AVAILABLE, TNA MUTE ON); `terrain` (solid colours, 360° or `page.terrain.arc_deg` arc, the two band labels).
- **WPT** (`airport_info`, `int_info`, `vor_info`, `user_wpt`): `page.info` ident (editable with the cursor: `cursor.text`,
  `charPos`), name, type, BRG, DIS, ELEV, lat/lon, runways (`RWY 09/27`, `5000X75FT ASPH`), frequencies (cursor row),
  approaches, nearest VOR radial and distance.
- **AUX**: `trip_planning` (page mode, FROM/TO, sensor data, DTK/DIS/ETE/ETA/fuel/endurance/range/efficiency),
  `utility` (timers, odometer, trip, RESET fields), `gps_status`, `system_status` (LRUs OK/FAIL, database, checklist file N/A).
- **NRST**: airports (header row, runway line, frequency rows with the cursor; ENT loads COM standby), VOR (frequency),
  intersections, frequencies, user waypoints, airspaces («NO AIRSPACES IN THE DATABASE»).
- **FPL**: `fpl_active` panel «ACTIVE FLIGHT PLAN», plan name `A / B`, approach, a D→ row when the direct-to waypoint is not
  a leg (ق44), DTK/DIS/ALT, the active arrow, insert row and end row, altitude edit, temperature-compensated altitudes,
  TOTAL, the pick list over it; `fpl_catalog` (stored plans and the selected plan's waypoints). On the map the legs' labels
  take the place of their waypoints' idents.
- **Windows** (`mfd.window.kind`): `dto`, `proc`, `hold`, `airway`, `tcomp` (and `fpl`, `nrst`) top right, drawn by
  `pfd_av.js` `drawWindowSet(ctx, box, unit, A, mark, solid)` with a solid backing on the MFD; the page menu (with ON/OFF
  marks for the map setup items) and confirmations there too; notices (`mfd.notice`) amber at the bottom centre.
- **Power-up** (`mfd.phase === "powerup"`, page `power_up`): our «POWER-UP / TRAINING AVIONICS / PRESS ENT TO CONTINUE» page: navigation
  data «TRAINING WORLD (FICTIONAL)», checklist file N/A without a file (CRG p104) or READY with one (our word). **Checklist**: without a
  file «NO CHECKLIST FILE»; with one the page of step B6-A (section «Step B6, checklists»).
- **Engine strip pages** (`displays.js`, `av.out.mfd.engine`, the MFD and the PFD in reversion): ENGINE (as before, the EGT
  pointer carries the hottest cylinder's number, IM 7-33), LEAN (fuel flow bar; per cylinder an EGT column on `egt.gauge`
  and a CHT column on `cht.lean_scale` with its red line; hottest in cyan; CYL SLCT boxes the chosen one; EGT/CHT numbers
  of the shown cylinder; ASSIST: the peak as a hollow block and DPEAK), SYSTEM (numbers, GAL USED, GAL REM in a field, cyan
  under the cursor at level `GAL_REM`). `engine.valid === false`: red X. Layout pixels: `eisPageLayout` (ق45).
- **Readability** (from the screenshots): labels flip to the left of their symbol at the right edge and are left out when
  the symbol is off the map; labels clear the ring of the marked waypoint; the group indicator moves above the profile.
- `readParams` adds `chtLean` (`cht.lean_scale`, else `cht.green`) and `cyl` (`av.eis_cylinders`).
- New value: `cht.lean_scale` [100, 500] °F (IM 7-33).
- `sim/avionics.js`: oil becoming hotter than `oil.temp_max` on LEAN or SYSTEM returns both strips to ENGINE (IM 7-32), like
  the red engine speed (IM 7-30), once when it happens; `sim/systems.js` now passes `eng.oilT_f` to the avionics.

## Review of steps B3 and B4 (track cessna-flight, decisions ق47–ق49)
Nine findings of the display review, each with a test in `tests/sim/display_review.test.mjs` (plus
`tests/sim/avionics-gdu.test.mjs` for the transponder) that failed before its fix.

- `sim/avionics.js`:
  - **Joystick pages**: `map.joystick.range_pages` and `pan_pages` in `data/avionics.json` (confirmed false). A turn
    on another page and a push there do nothing (`joyTurn` / `joyPush` return false). `setPage` to another page sets
    `map.pan = false`, `map.ptr = null`.
  - **Traffic map**: the joystick steps `mfd.tfcRange` through `av.traffic_ring_pairs_nm` (a new training value, default pair
    `map.traffic_ranges_nm.default` = 2/6, CRG p76-77). `av.out.mfd.page.traffic` gains `rings_nm` (the pair) and
    `range_nm` (the outer ring). `mfd.tfcRange` is saved with the MFD state (an old save without it opens on the default).
  - **Menus**: a `push` of the small FMS knob closes the open menu of that unit (`menus.rules.fms_push`, CRG p53 for the
    map setup).
  - **Transponder**: `S.prev.xpdrPw` (was the unit powered last step). The first powered step in the air turns GND into ALT.
    Landing switches back to GND only when the unit was powered on both steps. A save from before the flag counts as a
    power-up on its first step (a GND left in the air by the old bug becomes ALT).
- `site/v2/flight/pfd_av.js`:
  - `editField(ctx, s, x, y, px, charPos)`: the entry field with its character box, shared with `mfd_av.js`. `winFpl`
    draws `w.ins` (stage `ident`: the letters and the box; `confirm`: the field and ENT TO INSERT), no longer the empty row.
  - `blinks(A, unit, full)`: the unit's own softkeys, plus the AFCS flashes and the selected-altitude alert when `full`
    (the PFD picture). `unitSig` passes them, so the normal MFD's signature does not follow a PFD key's blink.
  - `altMetresBoxes(L, A, V)` → `{ sel, cur }`: the two metres boxes of ALT UNIT METERS. `drawAltBoxes` draws them.
    `displays.js` `drawAltTape` gets `top` (the tape clips below `sel`) and `gap` (no tape number in `cur`'s band).
  - `labelPlacer(ctx, R, keep)` → `{ side(x, y, dx, lines), centre(s, x, y, px, col, maxW) }`, and `rectsHit`: map labels
    whole inside R, never over a `keep` rect, preferring places clear of earlier labels, left out when nothing fits.
    `drawInset` uses it, with keep-outs for its orientation, range box, DCLTR and pointer box. A flight plan waypoint is
    named once, by the leg label.
- `site/v2/flight/mfd_av.js`:
  - `drawMap` places its labels with `labelPlacer`. Keep-outs come from `ownTexts()` (orientation, north pointer, range
    box with DCLTR, the pointer's box sized by its lines), the range ring's label, and `o.keep`. `pageNavMap` passes
    the group indicator's box (`groupBox`). The pointer's feature (`nearFeature`) is found before the labels.
  - `sideText` is gone.
  - `pageTraffic` draws the range box with the outer ring.
- `site/v2/flight/displays.js` `drawPfd`: in reversion the inset is not drawn while the PFD has a window, menu or
  confirmation (ق40).

### After the merge with cessna-flight-ui (this track)
- `sim/avionics.js`: `av.out.mfd.map.joy = { turn, push }` says what the MFD joystick does on the page shown: `turn` is
  `"range"` (a page of `map.joystick.range_pages`), `"rings"` (the traffic map, ق47) or `null` (no map: a turn does nothing);
  `push` is true on a page of `pan_pages`, or while panning (a push then ends it). It is read from the same sets as
  `joyTurn` / `joyPush`, so the sheet and the sim cannot disagree.
- `site/v2/flight/ui.js` `stickMap(c, sys)` adds `turns`, `pans` and `rings_nm` (the traffic page's pair) for the MFD joystick
  (the PFD one has no page rule: both true). The sheet's readout and the state lines show the ring pair on the traffic page,
  dashes and «no map here» on a page without a map; `pushInfo` gives the PAN push a hint on a page without the pointer, and
  the pad shows it while PAN is off. Test: `tests/sim/ui.test.mjs` («the MFD joystick's sheet says what the joystick does…»).

## Step B6, checklists (track cessna-flight)
Decisions ق61–ق66. CRG = Cockpit Reference Guide (p104-105 the checklist page, p149 its softkeys, p107 softkey colours).

### Files
- `data/checklists.json` (public, no text): `{ about, texts, sources, groups: [{ id, emergency?, variant?, lists: [{ id, variant?,
  items: [{ id, controls: [<control id>], expect?, variant? }] }] }] }`. Group `normal` (13 lists: preflight_cabin, before_start, start,
  after_start, taxi, runup, takeoff, climb, cruise, descent, before_landing, after_landing, securing) and `emergency` (`emergency:true`,
  10 lists: em_fire_start, em_fail_roll, em_fail_after_to, em_fail_flight, em_fire_flight, em_low_volts, em_cabin_fire, em_descent,
  em_display, em_low_vacuum (2017-2022 only)). `variant` = the panel that has it ("2017-2022" or "2023+"); `controls` = ids of
  `data/cockpit-controls.json` the item concerns (empty when none).
- `content/c172/cockpit-modes.json` key `mfd_checklists` (PAID, served by GET /api/cockpit/1 only; schema
  `content/schemas/cockpit-modes.schema.json` `chk_group` / `chk_list` / `chk_line`): `{ sources, chk_poh_ar, chk_poh_en,
  groups: { id: { chk_grp_en, chk_grp_ar } }, lists: { id: { chk_list_en, chk_list_ar } }, lines: { id: { chk_line_en, chk_line_ar,
  chk_act_en?, chk_act_ar? } } }`. `*_en` = the short Latin display line (G1000 style, plain ASCII), `*_ar` its Arabic sibling for the
  HTML panel. Numbers only as `{{v:id}}` / `{{v:id[i]}}` tokens of `data/c172s-training-values.json` (validate:content accepts them
  there, and only there: a `{{v:}}` in an old step or a sim/fail text is an error, since the flat cockpit resolves `{{fact:}}` alone;
  it refuses a number with a unit). `chk_poh_*` = the notice that the aircraft's own POH checklist always rules. `sources` (both files): AFH, PHAK and NAV3-IM (sections 3-4: several
  lists follow its procedures, in our words); the structure adds the CRG.
- `sim/checklists.js`: `buildChecklists(structure, texts, { variant, P })` → the unit's file `{ groups: [{ id, name, emergency,
  lists: [{ id, name, items: [{ id, text, action }] }] }] }` (upper-case Latin, tokens as values) or `null` without texts;
  `evalExpect(cond, sys, { P, controls })` → true / false / null; `checklistIssues({ structure, texts, controls, values, outs })` →
  problems (ids, controls and their variant, state keys, `sys.out` paths per variant, annunciation words, `v:` refs, both languages,
  same tokens, ASCII display lines, no number with a unit, the POH notice, the same sources in both files).

### expect (when the trainer can see an item done; nothing ticks itself in this step: Phase 6 reads it for auto-tick and grading)
`{ all: [c…] }`, `{ any: [c…] }`, `{ sw: "<state key>", is | in | min | max | at }` (`"cb.*"` = every key with that prefix),
`{ out: "<dotted path of sys.out>", is | min | max | has | lacks }`. `is` / `in`: a position word, true / false, or `"v:<id>[i]"`;
`min` / `max`: `"v:<id>"` only (no bare number); `at: "min" | "max"`: a knob at the end of its range (half a step, from the control's
`positions`); `has` / `lacks`: an array (`annun`) holds the word of `annun.list`. Unknown path → `null`.

### The page (`sim/avionics.js`, `out.av.mfd.chklist`)
`{ available, field: "group"|"list"|"items", group, list, item, groups: [{ id, name, emergency, lists, listIds }], items: [{ id, text,
action, checked }], finished, hasNext, goNext, canReturn, ids: { group, list, item } }`.
- CHKLIST (top row, softkey 12) or the large FMS knob after NRST opens the page; each time it opens the cursor is on the current item
  of the current list (`cursor_start`, `confirmed:false`: the CRG does not say; p104 steps 2 and 4 turn the large knob to reach GROUP,
  then CHECKLIST, which needs a cursor on neither).
- Large knob: the items (it scrolls them) ← back from the first item CHECKLIST ← GROUP ← (back from GROUP) the previous page group, and
  forward the same way back. Small knob: the group / the list / the item. A turn of n detents is n single steps. ENT on GROUP accepts
  the group and the cursor stays there (`ent_group`, `confirmed:false`: step 4 then turns the large knob to CHECKLIST); ENT on
  CHECKLIST accepts the list and puts the cursor on its first item (p104 step 5, the white box). CRG p104 steps 1-6 and p105 steps 1-4
  work key by key as written (`checklists.test.mjs`, review of B6-A).
- Items: either knob scrolls (p104 step 6). ENT (or CHECK) checks the selected item and selects the next; on the last one the cursor
  stays; ENT on a checked item moves on (ق64), and on the checked last item puts the cursor on GO TO NEXT CHECKLIST?; ENT there
  opens the next list of the same group (p105 steps 8-9). A knob forward past the last item also reaches it; back or CLR returns.
  CLR or UNCHECK (the CHECK label on a checked item, p149) removes the check.
- Status bottom left: *CHECKLIST NOT FINISHED* yellow, *Checklist Finished* green (p105 step 7).
- EMERGCY: the emergency group, cursor on CHECKLIST (p105); RETURN (dim until then) back to the list and item left. EXIT: the page
  shown before the checklist (p105 step 10). ENGINE: the engine softkeys.
- A power loss of the MFD clears the checks and the place (ق64, `confirmed:false`). The checks of each list are kept while powered.
- State `S.mfd.chk`: the checks by list id (the ids of the checked items) and the place with its ids (`at`; RETURN's place too). A new
  file (the subscriber's texts arriving, the other panel's lists after a variant switch: main.js serialize → new sys → restore) finds
  the place and RETURN's place again by id, else the same position clamped (a list that panel lacks: the one at its position, from its
  first item); checks of lists and items the new file lacks are dropped, not moved (review of B6-A; `checklists.test.mjs`, and the
  subscriber block of `flight_cockpit_test.js` switches the panel on em_low_vacuum). `restore()` reads the file again the same way; a
  file without ids (lists of strings) keeps the place by position (`avionics-gdu.test.mjs`, the round trip).
- No file: CHKLIST dim; CHECK, EMERGCY and RETURN dim; the page says NO CHECKLIST FILE; EXIT works (ق62).
- `data/avionics.json` `checklist_page` notes each behaviour with its source; `cursor_start`, `ent_group`, `ent_checked`, `scroll_to_next`,
  `next`, `power_loss`, `no_file` and `file_line` are `confirmed:false` with the reason (TODO-VERIFY «قوائم الفحص بالشاشة…»).

### Drawing (`site/v2/flight/mfd_av.js` `pageChecklist`)
Panel «CHECKLIST»; GROUP and CHECKLIST fields in cyan (the cursor box on the field the knob is on); one row per item: a box (a green
check mark once checked), the line on the left, the action on the right, dots between, green when checked; the selected item in a
white box (p104); a list longer than the page scrolls with the cursor (up/down arrows); bottom left the status, bottom right GO TO NEXT
CHECKLIST? (the cursor box when `goNext`). Power-up page and AUX SYSTEM STATUS: CHECKLIST FILE READY / N/A.

### The page wiring
`main.js`: `modesOnce()` (one GET /api/cockpit/1 for the modes and the lists); for a subscriber `feedChecklists()` sets
`ENV.checklists = buildChecklists(...)` on entering, after the gate answers and on a variant change. `ui.js` `createUI({ extra })`:
HTML added under an element's card and refreshed with it; `chk_panel.js` `checklistPanel` gives it for the MFD, the CHKLIST softkey
and, on the checklist page, the MFD keys: the Arabic lines with their check marks and the current item, the status, the POH notice;
a free explorer gets a note that the lists are for subscribers and why the page says NO CHECKLIST FILE. Arabic stays HTML over the
scene; the display shows Latin only.

### CDI softkey (ق61)
`softkey_levels.rules.lit`: a cycle key is drawn on (grey, black letters, CRG p107) only away from its `cycle.off` state; `off: null`
(CDI) = a selector, never drawn on (`confirmed:false`).

### The softkeys in `data/cockpit-controls.json`
`tools/flight/mk_controls.mjs` writes a softkey's `confirm_why` from `data/avionics.json`: each label marked `confirmed:false` with
its own `why` (labels sharing a reason listed together). The checklist row (CHECK/UNCHECK, RETURN, EXIT, EMERGCY) is drawn in CRG
p149, so its reason is the position read from an 11-box drawing, not "not drawn" (`controls.test.mjs`).

### Tests
`tests/sim/checklists.test.mjs` (data validator and broken copies, build per variant, the page logic of every key and knob, both
variants, no file, expect on a live sys, own words: no 6-word run shared with the G1000 guides when `BIRJIS_SRC_TEXTS` is set, the
Arabic panel); `tests/sim/mfd_draw.test.mjs` (the page with a file; its fake canvas also records the outlined rectangles, so the white
cursor box is checked around the selected item and no other, following the cursor, and absent while the cursor is on CHECKLIST); `tests/sim/wiring.test.mjs` (no file / the built file);
`tests/sim/avionics-gdu.test.mjs` (chk:check, the lit rule); `tests/flight_cockpit_test.js` (a visitor: CHKLIST dim, NO CHECKLIST FILE,
the card's note; a stub subscriber: CHKLIST opens the page, ENT checks, a list is finished and the next opens); `test:security` (the
new field names in the tripwire, sentence probes of the lists in every published file).

## Step B6, every control (track cessna-flight-ui, decisions ق67–ق72)
Proof that each of the 173 rows of `data/cockpit-controls.json` does its real job, in the cockpit and in the air, the five
modes on the new data, and the owner's table. The MFD checklist page (`goto:CHKLIST`, `chk:*`, the FMS keys on it) came from
the other track (step B6-A) and is judged for real since the merge (section «The checklist page in the every-control check», ق73).

### New outputs of `sim/systems.js`
- `out.ctl = { elevator, aileron, rudder, brake_l, brake_r, park, steer_deg }` (ق67): the commands the flight model reads.
  Elevator and aileron from `ctl.yoke` (+ pull, + right), rudder and the toe brakes (0..1) from `ctl.pedals`, `ctl.park`
  SET holds both brakes (IM 7-43). `steer_deg` on the ground: pedal arc up to `gear.steer_pedal_deg`, with one brake up to
  `gear.steer_brake_max_deg` (IM 7-20); 0 off the ground. Test: `tests/sim/flight_controls.test.mjs`.
- `out.elt = { transmitting, triggered }` (ق68): AUTO starts transmitting when `env.impact_g` (from the flight model,
  read only on a real step, dt > 0) reaches `elt.auto_g` (a game value, TODO-VERIFY) and keeps it; ON transmits; RESET
  stops it and re-arms AUTO. The switch lamp and the 121.5 transmission follow `transmitting`. State is saved.
  No producer of `env.impact_g` exists yet (Phase 4 must add it); the controls check gives it as the step's own env, so
  the judge reads it in `B.env` and fails an AUTO that an impact at `elt.auto_g` did not start (review B6-B R6).
- `out.fuel.supply`: fuel can reach the engine now (shutoff valve ON and the selected tank holds usable fuel), so the
  valve's effect shows at once while the engine still runs on the fuel in the lines.

### `tools/flight/controls_expect.mjs` (the judge, ق69)
- `snap(sys, env)` → `{ sw, held, env, out }`, plain JSON (`out` without `events` / `sounds`); `SNAP_SRC` is its source
  for `page.evaluate`.
- `judge(row, A, B, ctx)` → `{ ok, effect, how }`. The operation is read from the row's own key between the two snaps
  (press count, `.push` count, encoder clicks, a new position, a value, axes, a release). `ok`: what the function says
  happened given state A (the right key, the right `out` / `out.av` field, the bus or breaker consequence recomputed from
  the breakers and live buses). `effect`: something the crew sees or hears changed; false only where the real unit does
  nothing in that state (blank softkey, CRS on GPS without OBS, PLAY with nothing recorded, BC on a VOR, FLC reference at
  its limit, an A/P DISC tap with the AP off), with the reason in `how`.
- `ctx = loadCtx()` of `controls_check.mjs`: `{ P, C, AV, W, rows, ENVS, lightLevels, indicatedAirspeed }`.
- Tightened by the review of B6-B: the mixture must move the fuel flow its way (R1); the MFD page keys are judged on their
  own field of `out.av.mfd.page` (R2); a short MFD CLR closes what is open, only a press held `av.clr_hold_s` is the
  default-page hold (R3); UP/DN may leave a reference unchanged only at its limit (`afcs.pitch_limits_deg`,
  `sys.ap_vs_max_fpm`, `afcs.flc_range_kt`) (R4); DFLTS must bring back every setting of the default set (R5); the ELT in
  AUTO against `B.env.impact_g` and `elt.auto_g` (R6); MKR/MUTE over a marker mutes that tone and keeps MKR selected (R7);
  the fuel shutoff against the tank the selector takes (R8); STD BARO on `av.std_baro_inhg` read from `out.av.nav`, VFR on
  `av.vfr_code` and back to `out.av.xpdr.prev` (R13). More no-effect cases with their reason: UP/DN at the limit, DFLTS on
  the defaults, VFR on the VFR code with no code before it, AUTO after a jolt below the switch, shutoff ON with the selected
  tank empty.
- Rules still loose (review B6-B R11; TODO-VERIFY): "something in the unit's signature changed" is all that is checked for
  the FMS ENT key (outside the direct-to "not found" case), the FMS knobs turned inside a window, cursor or menu (not that
  the selection moved by the clicks), the MFD FMS push (cursor on or off), the PFD CLR outside a window, menu or cursor, a
  softkey `toggle:*` without a field of its own, a key pressed with the page menu open, and any FMS key without a rule.
  (The checklist page is not among them since the merge of B6-A: ق73.)

### `tools/flight/controls_check.mjs` (ق69)
- `ENVS.cockpit` (parked at the home airport) and `ENVS.air` (3000 ft, 110 kt, level). Each row runs its scenarios
  (every position, both directions, every softkey row where the key has a label, the setups a function needs) in both
  states and in each variant the row exists in; `SETTLE[id]` is the sim time a consequence needs (engine, flaps, tanks).
  A scenario may carry `env` (merged into the state's env for its setup, every step and every snap, e.g. over the outer
  marker), `states` (only in those states); a step may carry `env` (its run and its B snap, e.g. an impact for the ELT),
  so the judge reads in `B.env` what the systems were given (review B6-B R6, R7).
- Writes `docs/controls-check.json`: per id `{ variants, operable, why?, cockpit: { ok, how }, air: { ok, how } }`,
  sorted, no time. `--check` fails on a row not ok or a stale file. `checkRow`, `checkAll`, `render` are exported.
- A row is ok in a state when every judged step is ok and at least one changed what the crew sees or hears. The 10
  display rows (compass, AoA lights, PFD, MFD, engine strip, the three 2017-2022 standby dials, GI 275 screen, hour meter)
  are not controls: `operable: false` with `why`, and ok when they show their reading.

### The checklist page in the every-control check (ق73)
After the merge of B6-A (checklists) and B6-B (every control), `tools/flight/controls_expect.mjs` judges the MFD checklist
page on `out.av.mfd.chklist` (sim/avionics.js `chkView`, which now also gives `ret`, the place RETURN goes back to, and
`exitTo`, the page EXIT goes back to); `modeSig` of the MFD includes the page's place, cursor and checks.
- Lit or dim (`chkLit`): CHKLIST, CHECK/UNCHECK and EMERGCY lit only with a checklist file (CRG p104, ق62), RETURN only with a
  place pinned by EMERGCY, EXIT always. A key lit or dim against that rule fails; a dim key must change nothing (with no
  file: «no checklist file, CHKLIST is dim and does nothing», ok without an effect).
- With a file (`judgeChk`): CHKLIST opens the checklist page with the CHKLIST row, the cursor on the current item of the
  current list (`checklist_page.cursor_start`); CHECK checks exactly the selected item and selects the next (the last stays),
  `finished` true only when every item is checked; UNCHECK (the label of a checked item: `skAction` reads `label_alt`'s
  action) unchecks it and keeps the cursor; EMERGCY goes to the first emergency list on the CHECKLIST field and, from a
  normal list, pins that place for RETURN; RETURN goes back to that place and uses it up; EXIT goes to `exitTo` with that
  page's own row and keeps the place and the checks.
- The FMS keys on the page with a file, nothing in front of it (`judgeChkFms`): one detent of the large knob moves between
  GROUP, CHECKLIST and the items (from the first item back to CHECKLIST; back past GROUP it leaves the page), the small
  knob changes the group (first list) or the list (first item) or scrolls one item; past the last item either knob goes to
  GO TO NEXT CHECKLIST? (when the list has a next) and back; ENT on CHECKLIST selects its first item, on GROUP keeps the
  cursor there, on an item checks it and moves on (on a checked one only moves on; from the last to GO TO NEXT), on GO TO NEXT
  opens the next list; CLR unchecks a checked item, backs off GO TO NEXT, and with nothing to clear changes nothing; the
  push does nothing on this page. The checks of the list may change only where the key checks or unchecks.
- `tools/flight/controls_check.mjs`: `ctx.chkFile(variant)` is the file the page builds for a subscriber
  (`buildChecklists`), made from `data/checklists.json` with placeholder lines (the item ids): no paid line enters the check
  or `docs/controls-check.json` (`controls_check.test.mjs` probes it). A scenario with `chk: true` gives it in `env.checklists`
  of every step, one step before its setup. Scenarios: CHKLIST from every row that has it, with a file; each CHKLIST-row
  key with a file (CHECK on a checked item and through a whole list, RETURN after EMERGCY, EMERGCY twice, EXIT from the
  traffic page); the FMS knobs, ENT and CLR on each field. Without a file the earlier scenarios still run (the page reached
  with the large FMS knob: only EXIT works).
- Tests: `tests/sim/controls_check.test.mjs` (the judge refuses CHKLIST lit with no file or dim with one, a page not opened
  or opened elsewhere, a CHECK that checks nothing or another item too or leaves the cursor, an UNCHECK that leaves the check,
  EMERGCY with no return place, RETURN elsewhere, EXIT to another page or with the checks changed, a knob that does not move
  the field or jumps two items, ENT that checks nothing or does not open the next list, CLR that leaves a check or GO TO NEXT).

### `data/cockpit-controls.json`: `confirm_why_ar` (ق70)
Every `confirmed:false` row has `confirm_why_ar`, the reason in plain Arabic (`mk_controls.mjs` `WHY_AR`; an MFD twin
takes its PFD twin's; a softkey's is built from the same groups as its English `confirm_why`: each group of unconfirmed
labels with the Arabic of its own `why` from `data/avionics.json`, through `SK_WHY_AR`, which throws on a reason not written
there yet; merge of B6-A and B6-B). A confirmed row has none. The generator refuses a `confirmed:false` row without it.

### `tools/flight/controls_table.mjs` → `docs/cockpit-controls-table.md` (ق70)
`buildTable()` → `{ text, counts }`; `--check` fails on a stale file. Counts at the top (total, operable, works in the
cockpit, works in the air logic, needs confirmation, plus the partly assumed rows), then one table per panel area
(`AREAS`: a data group, or the rows of a camera with no group), then «أزرار تحتاج تأكيد». The function is `fn_ar` through
`ui.js` `factTxt` (the card's text), Latin runs go inside `<bdi>` (`bdiLatin`), the source through `sourceAr` (document and
printed page, the PDF page left out, the notes in Arabic). The air column says «نعم (منطق الأنظمة بالجو)» until the
flight page exists; a line at the top says it is confirmed again after the flight phases.

### Modes (`site/v2/flight/modes.js`, ق72)
Pure, exported, tested in Node on the real systems (`tests/sim/modes.test.mjs`):
- `failList(variant)`: `alt_static`, `vac` (2017-2022 only), `backup`. `failIsOn(sys, f)`, `failToggle(sys, f)`: the
  ALT STATIC AIR row itself (`air.alt_static`), `sys.fail("vacuum")`, the DISPLAY BACKUP row (`disp.backup`, real
  reversion: `out.disp.reversion`, both units show `pfd_eis`). `FAIL_AR` the button names.
- `failHints(sys, variant)`, `simHints(sys, variant, P)`: the hint lines when an effect cannot show (vacuum with the engine
  stopped; DISPLAY BACKUP or the sliders with both screens dark). In 2017-2022 the hint names the standby airspeed and
  altimeter as working without power, and the standby attitude indicator as turning on the engine's vacuum: below
  `sys.gyro_flag_vac_inhg` it says the GYRO flag shows until the engine runs (review B6-B R9).
- `simViewOf(S, out, P, source)`: what the displays draw in the simulation and failures modes (`state().mode.simView`).
- `failHints(sys, variant, { live })`, `simHints(sys, variant, P, { live })`: with `live` (free flight) the engine-off line
  that says the displays draw a representative flight is left out (review F1 of the free-flight core).
- `createModes(…).setLive(fn | null)`: free flight. `fn()` → `{ turn_dps, vsi_fpm, vs_fpm, lag }` of the flying aircraft;
  while set `simView` is null, «محاكاة» draws no slider and its line (turn rate, standard-rate chip, VSI against the true
  vertical speed) reads `fn()`, «أعطال» acts on the live systems as on the cockpit screen.
DOM: entering «أين الجهاز؟» closes an open sheet and card (answers come from a hit button or a group's chooser only);
`setVariant` to the other panel starts the checklist again. A failure key that is on carries `aria-pressed="true"` and
the accent colour (`.fl-modebox [data-f][aria-pressed="true"]` in the modes CSS).

### Browser test (`tests/flight_cockpit_test.js`, ق71 and ق72)
- Every activation of every operable element, hold, long press, the MET from the combined control and every knob push
  starts from the "running" state made in Node (`sys.serialize()` → `__flight.sys.restore`) and is judged by `judge`
  from snaps taken in the page (`SNAP_SRC`) before, while held and after. A note line lists the taps that do nothing in
  that state, as the real unit, with the reason.
- A block «the five modes on the new data» (1280x800, a stubbed subscriber, both variants): the quiz pool's hotspots all
  have a right answer with a hit button, ten answers by real taps (own button, or group button + chooser), the badge, a
  group button gives the chooser (never tiles); the checklist with the real steps' hotspot ids (read from the paid file,
  the texts replaced by placeholders): each step's elements lit and present in 3D, operating one ticks it, a variant
  switch starts the list again; the simulation sliders reach the view and the PFD, MFD and standby are redrawn, the hint
  with both screens dark; the failures: DISPLAY BACKUP reversion, ALT STATIC moving the airspeed, the hints, the vacuum
  failure (2017-2022) flagging the standby gyro.
- `FLIGHT_SIZES=1280x800[,390x844]` runs the per-size part at those sizes only.

## Phase 4: flight model (decisions ق74–ق78)
The binding interfaces of the pure flight-model modules; the design and its reasons are in `docs/flight-model-plan.md`
(where the two differ, this section wins). Steps F3–F14 build against this text; changing it is a docs commit with a
decision. Two lanes build at the same time without talking to each other:
- **lane A** = `sim/vec.js`, `sim/airframe.js` (F3), `sim/aero.js` (F4);
- **lane B** = `sim/ground.js`, `sim/gear.js` (F5), `sim/wind.js` (F6), `sim/airdata.js` (F11).

`sim/fdm.js` (F7) joins them; `sim/trim.js` (F8), the systems additions (F9), the calibrator (F10), `sim/autopilot.js`
(F12), `sim/loop.js` (F13) and `sim/hook.js` + `main.js` (F14) follow. `sim/atmosphere.js` (F2) exists before both lanes.

### Rules for every Phase 4 module (ق74)
- Pure, as all of `sim/`: no DOM, three.js, JSON import, `Math.random`, `Date.now`. Randomness only from `sim/rng.js`
  `createRng(seed)`, owned by the module that draws (only `wind.js` in Phase 4).
- Numbers: every aircraft or game number through `P.v(id)` (P from `makeParams`, passed in by the caller). Physical
  constants (g0, the ISA constants, the gas constant, γ) and unit conversions are imported from `sim/atmosphere.js`, never
  written again. Numerical-method constants (a finite-difference step, a Newton tolerance, an iteration cap) may stay in
  code with a comment saying so; anything that changes how the aircraft behaves is a row.
- Vectors are plain arrays `[x, y, z]`, 3×3 matrices arrays of 3 rows, quaternions `[w, x, y, z]`. No classes in state.
- A module with state has `serialize()` → plain JSON `{ v: 1, ... }` (numbers, strings, booleans, null, arrays, objects;
  never NaN or Infinity, which JSON turns into null) and `restore(o)` (throws on another `v`). The JSON round trip of a
  double is exact, so serialize → restore → step gives the same bits as step; each module's test checks it.
- Deterministic: the same inputs give bit-identical results in Node (no time, no unsorted key order in sums). Inputs are
  never changed; every result is a fresh object.
- Tests in `tests/sim/<module>.test.mjs` (`index.mjs` loads every `*.test.mjs`); the whole Node suite stays well under
  2 minutes.

What each module may import (a lane never imports the other lane's files; after F7 merges them, `gear.js` may move to
`vec.js`):

| module | step, lane | may import |
|---|---|---|
| `sim/atmosphere.js` | F2 (done) | nothing |
| `sim/vec.js` | F3, A | nothing |
| `sim/airframe.js` | F3, A | `vec`, `atmosphere` |
| `sim/aero.js` | F4, A | `vec`, `atmosphere` |
| `sim/ground.js` | F5, B | nothing (the caller passes `nav`) |
| `sim/gear.js` | F5, B | `atmosphere` (its own 3-vector helpers, a few lines) |
| `sim/wind.js` | F6, B | `rng`, `atmosphere` |
| `sim/airdata.js` | F11, B | `atmosphere` |
| `sim/fdm.js` | F7 | the modules above |
| `sim/trim.js` | F8 | `fdm`, `vec`, `atmosphere` |
| `sim/autopilot.js` | F12 | `atmosphere` |
| `sim/loop.js` | F13 | `fdm`, `airdata`, `autopilot` (the systems instance is passed in) |
| `sim/hook.js` | F14 | `loop`, `trim` |

### Frames and units
- SI inside: m, kg, s, N, N·m, rad, Pa, K. A field with a unit suffix is in that unit: `_ft`, `_kt`, `_deg`, `_dps`
  (°/s), `_fpm`, `_inhg`, `_hpa`, `_c` (°C), `_lb`, `_in`, `_gal`, `_g`, `_ms` (m/s), `_m`, `_n` (N), `_nm` (N·m), `_s`.
- **World W** (this contract's «Coordinates»): x east, y up (height above mean sea level), z south, metres; heading
  clockwise from north; magnetic variation 0 (`data/world.json`). Positions are absolute doubles (bounds ±100 km).
- **NED**: north, east, down. `W = [e, −d, −n]`, `NED = [−z, x, −y]` (`vec.nedToWorld`, `vec.worldToNed`).
- **Body B**: FRD, origin at the CG of the current loading: x forward along the fuselage reference line (horizontal in
  the IM side view of the standing aircraft), y right, z down. p = roll right, q = nose up, r = nose right.
- **Structural S**: FRD axes like B, fixed to the airframe, origin at the CG datum (`cg.datum_x` aft of the spinner tip:
  the lower front face of the firewall, IM 2-8) on the centreline, at ground level of the standing aircraft. From the values
  file's frame (X aft of the spinner tip, Y off the centreline, H above the ground standing): `s = [cg.datum_x − X, ±Y, −H]`
  (+Y right, −Y left). A station arm `a` (inches aft of the datum): `s_x = −a·IN`. A body position is `r = s − cg_s`.
- **Attitude**: `q` rotates B to NED (`v_ned = q ⊗ v_b ⊗ q*`), `R_bn` is its matrix (`v_ned = R_bn·v_b`). Euler ZYX: ψ heading
  (0 ≤ ψ < 2π, clockwise from north), θ pitch (nose up +), φ roll (right wing down +).
- **Velocities**: `v_b` = the CG's velocity over the ground (inertial) in B; the air-relative velocity is
  `va_b = v_b − R_bnᵀ·w_ned`, with `w_ned` the velocity of the air mass from `wind.js`.
- **Pilot inputs** (as `sys.out.ctl`, ق67): `elevator` +1 = yoke fully back (nose up), `aileron` +1 = full right roll,
  `rudder` +1 = full right pedal, toe brakes `brake_l`/`brake_r` 0..1 (the parking brake already folded in), `trim`
  (`sys.out.trim`) +1 = full nose-up trim. Surface deflection signs inside `aero.js` are lane A's choice; the F10 sign test
  (plan §3 test 17) checks the moments they give.

### `sim/atmosphere.js` (F2)
Constants (exported): `T0 = 288.15` K (`T0_C = 15` °C, `C_K = 273.15`), `P0 = 101325` Pa, `L_TROP = 0.0065` K/m, `H_TROP = 11000` m, `G0 = 9.80665` m/s²,
`R_AIR = 287.05287` J/(kg·K), `GAMMA = 1.4`, `EXP_P = 5.25588` (= g0/(R·L), the exponent of the published barometric
formula), `RHO0 = P0/(R_AIR·T0)` (1.2250 kg/m³), `A0` (speed of sound at sea level), `STD_INHG = 29.92126`; conversions
`FT = 0.3048`, `IN = 0.0254`, `NM = 1852`, `KT = 1852/3600` (m/s), `FPM = FT/60`, `LB = 0.45359237` (kg), `LBF = LB·G0` (N),
`DEG = π/180`, `INHG_PA = P0/STD_INHG` (Pa per inHg), `HPA_PA = 100`. Heights are treated as geopotential
(below 4.3 km the difference is under 0.07 %). Pressure altitudes are clamped to −500 m … 11 000 m (`H_MIN`, `H_TROP`).
```js
air(h_m, wx = {})  // h_m: height above MSL; wx = { qnh_inhg | qnh_hpa (default standard), isa_dev_c (default 0) | oat_ref_c,
                   //   ref_m (default 0: the height where QNH was set, a station elevation) }
  → { p, T, rho, a, sigma, palt_m, palt_ft, dalt_ft, oat_c, isa_dev_c }   // Pa, K, kg/m³, m/s, ρ/ρ0, ft, °C
isaTempC(palt_ft) → °C; isaSigma(palt_ft) → ρ/ρ0      // a standard day at a pressure altitude (the old modes.js helpers)
densityAltFt(sigma) → ft              // the standard-day height with that density ratio (air() uses it for dalt_ft)
pressureAt(palt_m) → Pa; paltOf(p_pa) → m              // the ISA pressure ↔ pressure-altitude relation
pressureAlt(elev_ft, qnh_inhg) → ft   // pressure altitude of a place at elev_ft whose altimeter setting is qnh (main.js)
indicatedAlt(palt_ft, baro_inhg) → ft // what an altimeter set to baro reads at that pressure altitude (its inverse)
qcFromTas(tas_ms, a) → Pa             // impact pressure (subsonic, compressible), a = an air() result
casFromQc(qc_pa) → m/s; tasFromCas(cas_ms, a) → m/s; casFromTas(tas_ms, a) → m/s
```
The model: the ISA deviation is the same at every height and measured at the pressure altitude (how the performance
tables use it): `T = T0 − L·palt + dev`, `p = P0·(1 − L·palt/T0)^EXP_P`, `ρ = p/(R·T)`. QNH fixes the pressure at `ref_m`
(the altimeter set to it reads `ref_m` there); between `ref_m` and h the column is hydrostatic with that temperature,
`dh = (T/T_isa)·dpalt` (closed form, solved by Newton for palt when dev ≠ 0). Without `wx` the results are a standard day
at `h_m` (palt = h). `ref_m` is clamped to the model's range; an ISA deviation beyond ±100 °C is clamped (a numerical guard,
not weather). Air data: `qcFromTas` and `casFromTas` take either sign of TAS (the pitot has none); `casFromQc` and
`tasFromCas` give 0 for qc ≤ 0 or CAS ≤ 0.

### `sim/vec.js` (lane A, F3)
Arithmetic on plain arrays, each returns a new array: `add(a, b)`, `sub(a, b)`, `scale(a, s)`, `madd(a, b, s)` (= a + b·s),
`dot`, `cross`, `norm`, `unit` (zero vector → `[0, 0, 0]`); 3×3: `mulMV(M, v)`, `mulMtV(M, v)` (Mᵀ·v), `mulMM`, `transpose`,
`inv3`; quaternions `[w, x, y, z]` (Hamilton, B → NED): `qMul(a, b)`, `qNorm(q)`, `qRot(q, v)` (B → NED), `qRotInv(q, v)`
(NED → B), `qToMat(q)` (= R_bn), `qFromEuler(psi, theta, phi)` (ZYX), `qToEuler(q)` → `[psi, theta, phi]` (psi in [0, 2π)),
`qDeriv(q, w_b)` (= ½ q ⊗ [0, w_b]); `nedToWorld([n, e, d])` → `[e, −d, −n]`, `worldToNed([x, y, z])` → `[−z, x, −y]`.

### `sim/airframe.js` (lane A, F3)
```js
createAirframe(P) → af   // static data built once from the rows (not state, never serialized)
af = { datum_x,                       // m, cg.datum_x
  wing: { S, b, A, mac, ... },        // m², m, —, m: wing.area (ft² → m²), wing.span, A = b²/S
  panels: [ ... ],                    // lane A's own shape, documented in airframe.js; read only by aero.js
  contacts: [ Contact ],              // the interface with gear.js, below
  prop: { centre_s, radius, axis_b: [1, 0, 0], disk_m2 },
  stations: { front_s: [l, r], rear_s, fuel_s: [l, r], bag_s: [a, b] } }   // S frame, m
massProps(af, P, load, fuel) → MassProps
  load = { front_lb: [left, right], rear_lb, bag_lb: [a, b] }   // default mass.default_load_lb
  fuel = { l_gal, r_gal }                                       // sys.out.fuel: tank totals, unusable fuel included
MassProps = { m, cg_s,                // kg; the CG in S (m)
  I: [[Ixx, 0, −Ixz], [0, Iyy, 0], [−Ixz, 0, Izz]], Iinv,      // kg·m², body axes about the CG (symmetric loading: Ixy = Iyz = 0
                                                               // unless the two tanks or front seats differ, then the full matrix)
  weight_lb, cg_in,                   // cg_in = arm of the CG, inches aft of the datum
  cg_fwd_in, cg_aft_in, inEnvelope, overweight }               // the IM 2-8 envelope at this weight; > weight.max_takeoff
```
- The empty aircraft: `weight.empty_standard` (it includes the unusable fuel and full oil, IM 6-10) at `cg.empty_in`,
  height `cg.empty_h`. Its inertia is a lumped-mass estimate: `mass.engine_lb` at `engine.center_x`, `mass.wing_lb`
  spread over the planform, `mass.tail_lb` [horizontal, vertical] on their surfaces, `mass.gear_lb` [nose, mains] at the
  wheels, and the rest of the empty weight along the fuselage, placed so that the empty CG is `cg.empty_in`.
- Occupants: front seats at `station.front_in`, `∓seat.front_y`, rear at `station.rear_in`, height `seat.cushion_top_h +
  mass.occupant_h_m`. Baggage at the middle of `station.bag_a_in` / `station.bag_b_in`, height `mass.bag_h_m`. Fuel: the
  usable part of each tank (above `fuel.unusable`/2) × `fuel.lb_per_gal` at `station.fuel_in`, `∓mass.fuel_y_m`, height
  `wing.chord_line_h`.
- Envelope (IM 2-8): forward limit `cg.fwd_1950_in` at 1950 lb or less, a straight line to `cg.fwd_2550_in` at 2550 lb;
  aft limit `cg.aft_in` at all weights. The FDM flies any loading; missions refuse one outside the envelope.

**Contacts (the lane A → lane B interface).** Every position comes from rows by these formulas (data frame X, Y, H, then
`s = [cg.datum_x − X, Y, −H]`), so lane B's tests can build the same list before `airframe.js` exists; F7 tests that both agree.

| id | kind | position (X, Y, H) | other fields | on contact |
|---|---|---|---|---|
| `nose` | wheel | axle `[gear.nose_x, 0, tire.nose_diameter/2]` | radius `tire.nose_diameter/2`, width `tire.nose_width`, `steer: true`, `brake: null`, `strut: 0` | |
| `main_l` | wheel | axle `[gear.nose_x + gear.wheelbase, −gear.track/2, tire.main_diameter/2]` | radius `tire.main_diameter/2`, width `tire.main_width`, `steer: false`, `brake: "l"`, `strut: 1` | |
| `main_r` | wheel | as `main_l` with `+gear.track/2` | `brake: "r"` | |
| `prop` | disk | centre `[prop.plane_x, 0, prop.ground_clearance + prop.diameter/2]` | radius `prop.diameter/2`, axis body x | crash `prop_strike` |
| `tail` | hard | the point of the bottom line of `fuselage.side_profile` (rows `[X, H_top, H_bottom]`) aft of the main axle with the smallest `H_bottom/(X − X_main)` | | event `tail_strike`; crash `structural` |
| `belly` | hard | the lowest bottom-line point between the nose and main axles (the first when several are equal) | | crash `belly` |
| `wingtip_l`, `wingtip_r` | hard | `[wing.root_le_x + wing.le_taper_back + wing.chord_tip/2, ∓wing.tip_end_y, wing.chord_line_h + wing.tip_end_y·tan(wing.dihedral_deg)]` | | crash `wingtip` |
| `fin_top` | hard | `[fin.tip[0], 0, fin.tip[1]]` | | crash `nose_over` |

Contact shape: `{ id, kind: "wheel"|"disk"|"hard", pos_s, radius?, width?, axis_s?, steer?, brake?, strut?, event: null|kind,
crash: null|cause }` (`pos_s` = the axle, the disk centre or the point; `axis_s` = `[0, 0, 1]` for a wheel, the line the axle
moves on, and `[1, 0, 0]` for the disk, its shaft). The pose of the IM side view is the **static pose**: every tyre touches
H = 0 there and that is strut compression 0 (+ = further compressed, the axle moving up the strut; the strut extends down to
`−gear.strut_ext_m` when unloaded). The prop disk's centre takes the verified clearance, not `prop.hub_h` (a pixel estimate).

### `sim/aero.js` (lane A, F4)
```js
aeroLoads(af, mp, kin, air, wind, ctl, eng) → AeroOut      // pure; called at every RK4 stage
AeroOut = { F_b, M_b,          // N and N·m about the CG, body axes: aerodynamics + propeller (thrust on the shaft line at the disk,
                               // torque reaction, gyroscopic, P-factor) + slipstream and swirl on the tail
  alpha_rad, beta_rad, tas_ms, qbar_pa,   // at the CG, from va_b
  CL, CD,                      // whole aircraft, on wing.area (trim, tests)
  alpha_horn_rad,              // local α at the stall-warning inlet, left wing leading edge (IM 7-62): fdm sounds the horn
  stalled: { l, r },           // a wing panel of that side past its section stall angle
  panels: [{ id, alpha_rad, cl, cd }] }   // for tests
```
- `kin`, `ctl`: below (the same objects gear gets). `air` = `atmosphere.air(cg height, wx)`. `wind` = `wind.at(...)`:
  `{ w_ned, rot_b }` (`rot_b` = the air's own rotation, subtracted from `w_b` for damping; `[0, 0, 0]` allowed).
- `eng` = `{ thrust_n, torque_nm, rpm }` (`sys.out.eng.thrust_n` exists; `torque_nm` arrives with F9, missing = 0).
- Ground effect from each panel's height above the ground plane (`kin.agl_m` and the panel's position); induced-drag
  ratio checked against `ge.reduction_table` (PHAK 5-11).
- Below `fdm.low_speed_ms` of air-relative speed the panel loads fade smoothly to zero (no NaN α or β at rest).
- Rows: `fdm.*`, `surf.*`, `ge.reduction_table`, the geometry rows (`wing.`, `flap.`, `aileron.`, `htail.`, `tail.`,
  `elevator.`, `fin.`, `rudder.`, `dorsal.`, `trim_tab.`, `fuselage.`, `prop.`), `flaps.positions`, `eng.inertia_kgm2`.
  Elevator angle = trim offset from `fdm.trim_elev_deg` + `ctl.elevator`·travel (`surf.elevator_deg`), clamped to the travel.

### The objects the FDM hands to aero.js and gear.js (built in F7; lanes use hand-made ones in their tests)
```js
kin = { t,                  // s
  pos_w,                    // CG in W (m)
  q, R_bn,                  // attitude (B → NED)
  v_b, w_b,                 // CG velocity over the ground in B (m/s); body rates (rad/s)
  cg_s, m,                  // the CG in S (m), mass (kg): from massProps, held over the step
  agl_m,                    // CG height above the ground under it (ground.at(x, z).h_m)
  gnd }                     // ground.at(pos_w[0], pos_w[2]) of this stage
ctl = { elevator, aileron, rudder, brake_l, brake_r, park, steer_deg,   // sys.out.ctl (ق67); elevator/aileron include the autopilot servo (F12)
  flaps_deg, trim,          // sys.out.flaps_deg (the motor's real angle), sys.out.trim
  chocks }                  // fdm state: the chocks are in (cockpit screen, preflight)
```

### `sim/ground.js` (lane B, F5)
```js
createGround(world, nav) → ground     // world = parsed data/world.json; nav = createNav(world, ...) of sim/nav.js
ground.at(x, z) → { h_m,              // terrain height MSL (m) = nav.terrainAt(x, z)·FT: the one terrain implementation
  n_w,                                // unit normal in W (y up), central differences of h; [0, 1, 0] on a flat airport
  surf: "paved" | "grass",
  area: null | { airport, kind: "runway" | "taxiway" | "ramp", id } }
```
Paved = inside a runway rectangle (`a` → `b`, ±`width_m`/2), within `width_m`/2 of a taxiway polyline segment, or inside a
ramp polygon (`points`); everything else is grass. No state.

### `sim/gear.js` (lane B, F5)
```js
createGear(P, contacts) → gear
gear.loads(kin, ctl, ground) → GearLoads   // pure: reads the gear state, changes nothing (RK4 calls it at every stage)
gear.commit(kin, ctl, ground, h) → events  // once per step after the RK4 step: stiction anchors, weight on wheels, the nose
                                           // wheel angle, touchdown/liftoff detection; returns that step's raw events
gear.serialize() / gear.restore(o)
GearLoads = { F_b, M_b,                    // N, N·m about the CG, body axes: all contacts together
  wheels: [{ id, load_n, comp_m, wow, slip_rad, v_roll_ms }],   // in contacts order
  hard: [{ id, load_n, pen_m }],           // disk and hard points
  wow }                                    // any wheel loaded: env.onGround
```
- A wheel acts at its contact patch (the tyre's lowest point along the ground normal), the disk at its circle's point
  nearest the ground, a hard point at itself. Strut: spring-damper along `axis_s`, bottom-out spring past the stroke.
  Rolling resistance by surface, braking on the mains from `brake_l`/`brake_r`, side force from the slip angle with a
  low-speed ramp, stiction anchors when stopped with brakes or chocks (no creep, no jitter), nose-wheel steering from the
  pedals while the nose strut is compressed (a bungee cap lets differential braking swing it to `gear.steer_brake_max_deg`).
- Strut and tyre parameters are lane B's rows, picked by `strut` (0 nose, 1 main): `gear.strut_k`, `gear.strut_c`,
  `gear.strut_stroke_m`, `gear.strut_ext_m`, `gear.bottom_k`, `gear.c_alpha`, `gear.collapse_n`; and `gear.mu_roll`
  [paved, grass], `gear.mu_brake`, `gear.mu_peak` [paved, grass], `gear.v_ramp_ms`, `gear.anchor_k`, `gear.anchor_c`,
  `gear.nose_slew_dps`, `gear.bungee_n`, `gear.hard_k`, `gear.hard_c`, `gear.hard_mu`,
  `gear.wow_debounce_s` (`gear.hard_crash_n` retired in Phase 5, ق120), with the
  existing `gear.steer_pedal_deg`, `gear.steer_brake_max_deg`, `limit.sink_fps`, `limit.sink_crash_fps`,
  `limit.excursion_kt`.
- Raw events (`{ t, kind, ... }`; fdm.js adds `kias` and the runway-relative place): `liftoff { wheel }` (the last loaded
  wheel unloads), `touchdown { wheel, sink_fps, pitch_deg, roll_deg, x_m, z_m }` (the first wheel loads after
  `gear.wow_debounce_s` in the air), `hard_landing { sink_fps }` (sink above `limit.sink_fps`), `tail_strike { pitch_deg }`,
  `runway_excursion { gs_kt }` (a loaded wheel off paved above `limit.excursion_kt`), `crash { cause, id }`: `prop_strike`,
  `wingtip`, `belly`, `nose_over` (any contact of `prop`, a wingtip, `belly`, `fin_top`), `structural` (`tail` touching the
  ground faster than `limit.sink_fps`, ق120; slower, or resting on it at any load, only `tail_strike`), `gear_collapse` (a strut load above `gear.collapse_n`), `terrain` (a
  wheel reaching the ground with a sink above `limit.sink_crash_fps`; the event carries that wheel's `sink_fps`, review F5 of
  the free-flight core, so that the crash screen can say it). `structural` also carries `sink_fps`.
- The static pose: standing still with `mass.default_load_lb` and full tanks, the pitch is within ±0.5° of 0 and the CG
  height within ±3 cm of the static pose (an F7 test; lane B chooses the strut rows so it holds).

### `sim/wind.js` (lane B, F6)
```js
createWind(P, { seed }) → wind
wind.set({ dir_deg, kt, gust_kt = 0, turb = 0 })  // mean wind FROM dir_deg (true = magnetic) at wind.ref_h_m above the ground;
                                                   // turb 0 none, 1 light, 2 moderate, 3 severe; gust_kt > 0: seeded 1−cos gusts
wind.gust({ kt, dur_s, dir_deg })    // one discrete 1−cos gust from the next step (missions)
wind.step(h, { agl_m, tas_ms })      // advance the turbulence filters and gusts once per fdm step (after RK4)
wind.at({ agl_m, R_bn }) → { w_ned, rot_b }   // m/s, the air's velocity (power-law profile below wind.bl_top_ft + the
                                              // turbulence and gusts held over the step); rad/s in body axes
wind.mean(agl_m) → { dir_deg, kt }   // env.wind_dir / env.wind_kt
wind.serialize() / wind.restore(o)   // settings, filter states, gust timeline, the rng state
```
Rows: `wind.ref_h_m`, `wind.profile_exp`, `wind.bl_top_ft`, `turb.*` (MIL-F-8785C form, Dryden), `gust.*`. No wind
(`kt 0`, `turb 0`, `gust_kt 0`) gives exactly `[0, 0, 0]`. One `createRng(seed)` inside: the same seed and calls give the
same numbers; another seed **in the domain 1..2³²−1** gives others. Outside it the seed folds as `sim/rng.js` does
(`Math.floor(n) >>> 0`, then 0 → 1: seed 0 runs as 1, 1.7 as 1, −0.5 as 2³²−1, 2³² + 5 as 5, a non-number as 1), and
`wind.seed` is the seed in use after that fold (review B4, ق89).

### `sim/airdata.js` (lane B, F11)
```js
createAirdata(P) → ad
ad.step(h, sens, out) → AirData   // once per fdm step; out = sys.out (alt_static, fail.pitot_blocked, flaps_deg)
ad.serialize() / ad.restore(o)
AirData = { adc: { ias_kt, kcas, tas_kt, palt_ft, vs_fpm, oat_c },   // what the air data computer senses (lags, alternate static)
  sb: { ias_kt, palt_ft },        // the standby instruments: the same pitot and static ports (IM 7-11)
  slip,                           // ball offset in trapezoid widths (±1.5 drawn), from the lateral specific force
  turn_dps,                       // heading rate
  aoa }                           // 0..1 for the AoA indication (green 0.1/0.3/0.5, amber 0.7, red 0.88)
```
`indicatedAirspeed` moves here from `modes.js` (which keeps a re-export). Pitot blocked → IAS 0 (as today); ALT STATIC AIR ON
→ IAS through `asi.alt_static_*`, the static pressure lowered by `airdata.alt_static_cp`·q (altimeter within
`asi.alt_static_alt_max_ft`, IM 3-29). Lags `airdata.*_tau_s`, ball scale `airdata.ball_k`, AoA mapping `airdata.aoa_deg` (body angle of attack; [−9.2, 13.1] since
review F7, chosen so the amber chevron lights at the horn's onset and not the red one, the red at the stall, and not the amber
at 1.3 Vs, at every flap setting and CG: `tests/sim/aoa_scale.test.mjs`).
The indicated altitude stays `atmosphere.indicatedAlt(palt_ft, baro)` on the display side, as today.

`sens` (built by `fdm.sens()` after each step; lane B's tests make their own):
```js
sens = { t,
  p_pa, T_k, rho, oat_c, palt_ft,     // the static air at the CG (atmosphere.air), true values
  msl_ft, agl_ft,
  tas_ms, alpha_rad, beta_rad,        // from va_b at the CG
  qc_pa, kcas,                        // impact pressure (atmosphere.qcFromTas) and the calibrated airspeed from it (kt)
  vs_ms, gs_ms, trk_deg,              // true vertical speed (up +), ground speed, track
  hdg_deg, pitch_deg, roll_deg, w_b,  // attitude; body rates (rad/s)
  f_b, nz,                            // specific force in B (m/s²: at rest [0, 0, −g0]), load factor = −f_b[2]/g0
  horn, onGround, flaps_deg }         // the stall horn sounds (fdm: alpha_horn_rad above fdm.horn_alpha_deg)
```

### `sim/fdm.js` (F7)
```js
createFdm(P, { af, ground, wind, wx }) → fdm
fdm.step(h, inp)          // inp = { ctl, eng, fuel, load? }: one classic RK4 step of h (1/120 s) on (pos_w, q, v_b, w_b); aero
                          // and gear re-evaluated at each stage, inputs and mass held over the step; q renormalised; then
                          // gear.commit, wind.step, limits and events
fdm.kin() / fdm.sens() / fdm.env()   // the last step's kin, sensor snapshot and env part
fdm.events()              // drain: gear's raw events (enriched) and fdm's own
fdm.setState(partial) / fdm.serialize() / fdm.restore(o)
State = { v: 1, t, pos_w, q, v_b, w_b, chocks, crashed: null | { cause, t }, load, wx,
  flags: { horn, stalled, overspeed, flapOver, overG, inAir }, gear: gear.serialize(), wind: wind.serialize() }
```
Derivatives: `pos_w' = nedToWorld(R_bn·v_b)`, `q' = qDeriv(q, w_b)`, `v_b' = (F_aero + F_gear)/m − w_b × v_b + R_bnᵀ·[0, 0, g0]`,
`w_b' = I⁻¹·(M − w_b × I·w_b)`. A crash freezes the state (velocities zero) and keeps `crashed`.
- `env()` for `sys.step`: `{ t, x_m, z_m, msl_ft, agl_ft, alt_ft, palt_ft, tas_ms, tas_kt, gs_kt, vs_fpm, hdg_deg, trk_deg,
  pitch_deg, roll_deg, rho, oat_c, onGround, wind_dir, wind_kt, g_load, impact_g, crashed }`. `alt_ft` keeps its meaning
  (the static pressure altitude). `impact_g` = the step's longitudinal deceleration in g (ELT AUTO, ق68).
- fdm's own events: `stall_horn { on }`, `stall { side }`, `overspeed { kias }` (above `spd.vne`), `flap_overspeed { kias,
  flaps_deg }` (above `spd.vfe_10` / `spd.vfe_full` for the flap angle), `over_g { nz, limit }` (`load.*` by flap state),
  `crash { cause: "structural" }` (|nz| above `limit.ultimate_factor` × that limit), `bounds { x_m, z_m }` (outside
  `world.bounds`: a warning, never a crash). gear's `touchdown` gets `kias`, and on a runway `rwy`, `x_from_thr_m`,
  `cl_dev_m`. Every kind fires on entering its condition and re-arms on leaving it.

### Later steps (fixed here so F7 can call them)
- `sim/trim.js` (F8): built as `trim(P, fdm, target, opts)`, on the fdm itself rather than on the airframe; see «Phase 4,
  F8» at the end (the plan here was `trim(P, af, target)` → `thrust_n`).
- `sim/systems.js` (F9): `out.eng.torque_nm`, the autotrim input `env.ap_trim`, ELT AUTO from `env.impact_g` (exists),
  the engine stopped by `crash { cause: "prop_strike" }`.
- `sim/autopilot.js` (F12): `createAutopilot(P)`, `ap.step(h, sys.out.ap, sens, ctl)` → `{ elevator, aileron, ap_elev,
  ap_ail, ap_trim }` (servo effort −1..1, + nose up / right wing down); rows `apsv.*`.
- `sim/loop.js` (F13): `createLoop({ P, sys, fdm, airdata, autopilot })`; `loop.step(h)` = (1) `ctl` from `sys.out` + chocks,
  (2) autopilot, (3) `fdm.step`, (4) `airdata.step`, (5) `env = { ...fdm.env(), ias_kt, vs_fpm, palt_ft and alt_ft from the
  ADC, ap_elev, ap_ail, ap_trim, the page's arrays }`, (6) `sys.step(h, env)`; `loop.serialize()` = `{ v, sys, fdm, airdata,
  autopilot }`.
- `sim/hook.js` (F14): `window.__sim` as plan §3.1; `window.__flight.env` = a copy of the env handed to `sys.step`.
  `__sim.seed(n)` returns the seed in use (`wind.seed`, after the fold of «sim/wind.js»), and tests that need two different
  sequences pick two integers in 1..2³²−1 (ق89).

### The rows (F1, ق76) and who changes them
Every Phase 4 row was added in F1 with a first value. A lane changes values in place (one row per line) and adds a new
row only directly after a row of its own prefix, never at the end of the file.
- **lane A**: `fdm.`, `mass.`, `inertia.`, `station.`, `surf.`, `ge.`, the new `cg.` rows (`cg.fwd_*`, `cg.aft_in`,
  `cg.empty_*`) and `fuel.lb_per_gal`.
- **lane B**: the new `gear.` rows (listed above), `limit.`, the new `wind.` rows, `turb.`, `gust.`, `airdata.`,
  `asi.alt_static_alt_max_ft`, `asi.alt_static_max_kt`.
- **later**: `apsv.` (F12), `turn.standard_rate_dps` (F10 pilot). F10's calibrator is the only writer of calibrated values
  after the lanes. Every other row (geometry, IM numbers, `eng.*`, `sys.*`) is read-only for Phase 4.
- Pure game prefixes (every row `source: "قيمة لعبة"`, checked by `tests/sim/params.test.mjs`): `fdm.`, `mass.`, `gust.`,
  `airdata.`, `apsv.`.

### Phase 4, lane A (airframe, aero)
Extensions of the sections above, as built in F3–F4 (decisions ق79–ق84). Nothing above changes meaning.
- `af` has more fields than listed: `wing: { S, b, A, mac, mac_le_s, mac_y, S_panels, dihedral_rad, shift_m }`
  (`shift_m`: the flight model's wing sits that far forward of the drawn wing so its MAC starts at `cg.lemac_in`, ق80; the
  3D model and the `wingtip_*` contacts stay on the drawing, 0.138 m behind the sim wing), `surfaces: { wing, htail, fin:
  { S, b, A } }`, `body: { side_m2, plan_m2, side_c_s, plan_c_s, length_m }`, `horn: { pos_s, inc_rad, y_s, z_s, flap }`,
  `empty: { m, cg_s, I, fuse_dz_m, fuse_tilt, items }`, `prop.inertia_kgm2`, and `coef` (the ids aero.js reads, for the
  calibrator). `af` is deep-frozen. Panel shape: `{ id, kind: "wing"|"htail"|"fin", surf, side: −1 left|0|+1 right, y0, y1,
  area, chord, pos_s (quarter chord), x_s, y_s, z_s (strip axes in S), inc_rad, ctl: null|"flap"|"aileron"|"elevator"|
  "rudder", ctl_frac, ctl_E, corners_s }`.
- The forward CG line runs between the weights of the new row `cg.fwd_line_lb` ([1950, 2550], IM 2-8).
- `aeroLoads(af, mp, kin, air, wind, ctl, eng, out)`: the 8th argument is optional; an AeroOut from an earlier call is
  filled in place and returned (no new objects). An RK4 stepper that keeps the four stage results must pass four different
  `out` objects (or none). The CG is `mp.cg_s` (`kin.cg_s` is not read; F7 keeps the two equal). `wind` and `eng` may be
  `null` (still air, no engine); `kin.agl_m` not finite (e.g. `Infinity`) = no ground effect.
- AeroOut also has `eps_rad` (downwash angle at the tail), `slip_dv_ms` (far-wake slipstream increment), `ge_phi` (the wing's
  area-mean ground-effect factor, 1 = none), `Di_n` (the wing's induced drag, N). `CL`, `CD` are the free-stream aerodynamic
  force (no propeller, and not the slipstream's increment on the tail: power changes `F_b`, `M_b`, never `CL`, `CD`) in
  stability axes over ½ρ·max(V, `fdm.low_speed_ms`)²·`wing.area`: the usual coefficients at V ≥ `fdm.low_speed_ms`, finite
  below it (the force fades, the divisor stays), 0 at rest (review A4). `panels` is in `af.panels` order; each also has
  `slip`, the strip's share in the slipstream (0 on the wing).
- Slipstream on the tail (review A2): the far wake of momentum theory contracts to R·√((V + Δv/2)/(V + Δv)) about the shaft
  (R with no increment). A tail strip's share = the part of its span line (seen along the shaft) inside that circle ×
  `fdm.slip_frac` [tailplane, fin] (how much of the increment reaches the tail; the geometry decides where). The part in the
  wake takes Δv and the swirl at its own middle, the swirl's direction averaged over it (a fin strip across the shaft line
  feels opposite swirl above and below, which cancels); a strip outside the circle (the outer tailplane strips, up to climb
  speeds) takes neither. `fdm.tail_eta` applies to the rest of each strip.
- `alpha_horn_rad` = local angle at the inlet + its incidence + τ·δ_flap − Δcl_max(δ_flap)/a: the flap's shift measured
  against its stall, so one threshold `fdm.horn_alpha_deg` works at every flap angle (ق84).
- The air must come from ahead at `fdm.stall_flag_min_ms` or more (game row, 10 m/s, below any stall speed) for a strip to
  count in `stalled` (separated, flow along its chord forward, its local speed at the gate) and for the inlet to give a
  reading; otherwise `alpha_horn_rad` is 0. So F7 can fire `stall_horn` and `stall` from these fields as they are: parked or
  taxiing in a tailwind or crosswind, or with the struts bouncing, there is no stall and no horn (review A1). A −0 in `v_b`
  gives the same output as +0 (a JSON round trip turns −0 into 0).
- Control deflections (degrees from `surf.*`, `fdm.trim_elev_deg` = [nose-down, nose-up] trim offset): elevator TE up =
  `trim·travel + elevator·(surf.elevator_deg[0] up | [1] down)`, clamped to the travel; aileron +1 = right aileron TE up by
  `surf.aileron_deg[0]`, left TE down by `[1]`; rudder +1 = TE right. `ctl.elevator`, `aileron`, `rudder` and `trim` are each
  held to −1..1 first (a pilot input plus an autopilot servo may pass 1; no surface goes past its travel). `ctl.flaps_deg` is
  clamped to 0..last `flaps.positions`.
- `export const PROP_SPIN = 1` (clockwise from the seat, PHAK 5-31): the torque reaction is −Q about +x (rolls left).
  Helpers exported for tests and F10: `helmbold(A)`, `camberTheory(m, p)`, `flapTheory(E)`, `geFactor(h_over_b)`.

## Phase 4, lane B (ground, gear, wind, airdata)
What lane B built beyond the text above (the sections «sim/wind.js», «sim/ground.js», «sim/gear.js», «sim/airdata.js»
still hold; these are additions and the exact meanings the text left open).

### `sim/wind.js` (F6, ق85)
- `wind.set(o)`: `dir_deg` and `kt` keep their value when missing; `gust_kt` and `turb` default to 0 (a call without them
  stops the gusts and the turbulence at once). `gust_kt` is the gust's size **above the mean wind** at `wind.ref_h_m` (a
  METAR «G25» over 15 kt is `gust_kt: 10`). `turb` is rounded and clamped to 0..3. Returns `wind.get()`.
- `wind.get()` → `{ dir_deg, kt, gust_kt, turb }`; `wind.seed` (getter); `wind.turbParams(agl_m, level)` → `{ s: [σu, σv, σw],
  l: [Lu, Lv, Lw] }` (m/s, m) for tests and the hook.
- `wind.at()` → `rot_b` is always `[0, 0, 0]` (ق85). The turbulence is in the mean wind's frame (u along the direction the
  wind blows to, v to its right, w down) and isotropic above `turb.high_base_ft`.
- `wind.step(h, { agl_m, tas_ms })`: V = max(|tas_ms|, `turb.v_min_ms`). Nothing is drawn from the rng while `turb` is 0
  and `gust_kt` is 0.
- State: `{ v: 1, seed, rng, set, t, x: [u, v, w], next_gust_t, gusts: [{ t0, dur, kt, dir_deg }], gv: [n, e] }`.
- New rows (after `turb.high_base_ft`): `turb.sigma_w_k`, `turb.low_coef`, `turb.low_exp` (MIL-F-8785C form, to verify),
  `turb.h_min_ft`, `turb.v_min_ms` (game). `gust.rise_s` is the whole gust's duration, now [2, 5] s (game).

### `sim/ground.js` (F5, ق86)
- It imports `FT` from `sim/atmosphere.js` (the units rule of ق74 wins over «nothing» in the import table) and nothing else.
- `ground.pavedAt(x, z)` → the `area` alone (null on grass), for callers that need no height.
- The normal's central differences use a 1 m half step (a numerical-method constant in the code). Every paved feature of
  an airport is skipped at once when the point is outside that airport's box (the features' extent ± their width).

### `sim/gear.js` (F5, ق87)
- `GearLoads` also carries `nose_deg` (the nose wheel's physical angle, degrees, + right) and, per wheel, `surf` (the
  ground under it, null when it is not touching) and `anchored` (held by a stiction anchor). `gear.reset()` gives the fresh
  state (for `fdm.setState` after a teleport); `gear.contacts` is a copy of the list it was made with.
- What it reads: `kin.t, pos_w, R_bn, v_b, w_b, cg_s`; `kin.agl_m` (optional: above twice the aircraft's reach nothing is
  evaluated and the ground is not asked) and `kin.gnd` (optional: the CG's ground, to skip contacts well above its plane).
  `kin.q` and `kin.m` are not read. From `ctl`: `rudder`, `brake_l`, `brake_r`, `park` (true or "SET" = both toe brakes
  full), `chocks` (truthy). **`ctl.steer_deg` is not read**: the gear makes the physical nose-wheel angle itself from
  `ctl.rudder` (× `gear.steer_pedal_deg` while the nose strut is loaded, centred in the air, at `gear.nose_slew_dps`) and
  the bungee's castering; `sys.out.ctl.steer_deg` stays the kinematic command of the cockpit, and the 3D model (F14)
  should draw `GearLoads.nose_deg`.
- Anchors: a wheel is anchored below `CAPTURE`·`gear.v_ramp_ms` (CAPTURE = ½, a named method constant in the code: the
  hysteresis against the drop above `gear.v_ramp_ms`, review B6). The nose wheel's anchor holds it along its rolling
  direction only (sideways the tyre force stays, so a parked aircraft can pivot about a braked main wheel); chocks hold
  every wheel both ways without a limit and lock the castering. A chocked wheel that lifts (a transient of full power with the
  elevator rocking the aircraft onto its nose or tail; statically neither end lifts, review R9) keeps its anchor and is held to it in the ground plane while its tyre's
  lowest point is below `gear.chock_h_m` (F7, ق92); `GearLoads.wheels[i].anchored` is true for it, with `load_n` 0.
- Events: `liftoff.t` is the time the last wheel unloaded (the event itself comes `gear.wow_debounce_s` later, from that
  later commit); `liftoff.wheel` is the wheel that carried the most at the last commit with weight on wheels. A touchdown
  needs the phase "air" (after a liftoff, or a first commit with no wheel loaded), so a bounce shorter than the debounce
  gives no second touchdown. The very first commit only sets the phase (no event). `touchdown.x_m`, `z_m` are that wheel's
  contact patch in W. `crash: terrain` is checked for the wheels (the hard points carry their own
  cause). Every kind fires on entering its condition and re-arms on leaving it. A hard point with `crash: "structural"` or
  `event: "tail_strike"` (the tail of the table) never crashes by touching: touching gives `tail_strike { pitch_deg, sink_fps }`, and only
  touching faster than `limit.sink_fps` gives `crash { cause: "structural" }` (review B1: the first version fired the
  table's `structural` on any touch; Phase 5, ق120: the load rule `gear.hard_crash_n` 3000 N crashed on a slow scrape
  and on the weight resting on the tail, and is replaced by this impact speed).
- The strut rows are chosen so k·ext is the static load of the standard loading (`mass.default_load_lb`, full tanks:
  1052.8 kg, CG 39.3 in): nose 2768 N, each main 3775 N, together 0.06 % under the weight. Another loading moves the
  static pose by ΔN/k (a few cm).
- The test rig `tests/sim/lib/gear_rig.mjs`: `contactsFromRows(P)` is the «Contacts» table computed from the rows, the
  `event` and `crash` columns included (F7 should check `airframe.contacts` against it, every field), `massFromRows(P, load, fuel)` the mass formulas, `createRig(...)` the
  RK4 loop at 1/120 s with `gear.loads` at every stage and `gear.commit` after the step: the order F7's `fdm.step` uses.

### `sim/airdata.js` (F11, ق88)
- Also `ad.get()` (the last `AirData`, null before the first step and after `restore`/`reset`) and `ad.reset()` (a fresh
  state for `fdm.setState`: the next step starts every lag at its new value, nothing trapped). `indicatedAirspeed` is the
  same function as before; `site/v2/flight/modes.js` imports it from here and re-exports it.
- What it reads: from `sens`: `p_pa`, `qc_pa`, `rho`, `tas_ms`, `oat_c` (or `T_k`), `t`, `vs_ms` (only to start the VS lag),
  `alpha_rad`, `f_b`, `w_b`, `roll_deg`, `pitch_deg` (and `flaps_deg` when `out.flaps_deg` is missing); from `out`:
  `alt_static`, `flaps_deg`, and `fail.pitot_blocked`, `fail.pitot_drain_blocked`, `fail.static_blocked`. **The last two
  are not in systems.js's failure list yet**: the failures step (F13) adds them there (`sys.fail(name, on)`); until then
  only tests set them. `pitot_drain_blocked` traps the pressure the pitot line held (p + qc from a healthy line; the static
  p when `pitot_blocked` had already bled it at the last step, so the ram blocked first and the drain later still reads 0
  in level flight; the state carries `bled` for that, review B3) (the airspeed then follows the altitude:
  2000 ft of climb is 7.1 kPa from sea level and 6.5 kPa from 3000 ft (5.6 kPa only near 9000 ft, `sim/atmosphere.js`
  pressureAt), above the impact pressure of 163 KCAS, 4.4 kPa); `static_blocked` traps the static ports'
  pressure (the altimeter freezes, the VS goes to 0); the ALT STATIC AIR valve bypasses blocked ports.
- `adc.kcas` is the CAS of the sensed impact pressure (pitot line − the outside or trapped static), lagged like the IAS;
  `adc.ias_kt` its calibration for the source in use. With the alternate source the published table's cabin effect is in
  the IAS only (the KCAS and TAS stay those of the outside static); the altimeter sees `p − airdata.alt_static_cp·½ρV²`.
- `sb` equals `adc` today (same pressures and lags, IM 7-11); a separate standby lag would be new rows.
- `adc.palt_ft` is a pressure altitude; the display keeps `atmosphere.indicatedAlt(palt_ft, baro)`. `adc.vs_fpm` is the rate
  of the pressure altitude (in non-standard air it differs from the geometric rate, as the real instrument does).
- `slip` is not limited here (the PFD draws ±1.5). A centred ball is +0. `turn_dps` is 0 within 0.06° of θ = ±90°.
- `aoa` is 0 (the indicator dark) while `sens.kcas` (the true calibrated airspeed: the flow at the vane, not the pitot's
  reading, so a blocked pitot leaves it) is below `airdata.aoa_min_kt` (20 KCAS, a game value; review F3: parked, the
  fdm's velocity is ~1e-5 m/s and its angle any value, so the chevrons flickered between 0 and 1).

## Phase 4, F7: `sim/fdm.js` as built (decisions ق90–ق92)
Extends «`sim/fdm.js` (F7)» above; nothing there changes meaning except where this section says so.
```js
createFdm(P, { af, ground, wind, wx, world, seed, state, aero, gear }) → fdm
//   af     createAirframe(P), made when missing           ground  createGround(world, nav) or any { at(x, z), height?(x, z) }
//   wind   createWind(P, { seed }), made with `seed` (default 1) when missing          wx  air()'s weather (QNH, ISA dev.)
//   world  the parsed world file (optional): world.bounds (event bounds) and the runways (the touchdown's place)
//   state  a setState partial for the start (default { x_m: 0, z_m: 0, hdg_deg: 0, onGround: true })
//   aero, gear   false switches that load off: integrator tests only (the aircraft always has both)
fdm.step(h, { ctl, eng, fuel, load })   // every input keeps its last value when missing (it is state)
//   ctl = { elevator, aileron, rudder, brake_l, brake_r, park, steer_deg, flaps_deg, trim }  (sys.out.ctl + flaps_deg + trim)
//   eng = { thrust_n, torque_nm, rpm }   fuel = { l_gal, r_gal } (tank totals)   load = { front_lb: [l, r], rear_lb, bag_lb: [a, b] }
fdm.kin() / sens() / env() / detail()   // the snapshot after the last step, fresh objects
fdm.deriv(inp, { meanWind }) → { dv_b, dw_b, f_b, nz, wind_b, aero: { alpha_rad, beta_rad, CL, CD, stalled, alpha_horn_rad },
  mass: { m, cg_s } }   // wind_b = R_bnᵀ·w_ned of the air used; meanWind: true = wind.mean alone (no gusts, no turbulence)
fdm.events() / setState(partial) / setChocks(on) / serialize() / restore(o, { keepEvents })
fdm.af, fdm.wind, fdm.gear, fdm.ground; getters fdm.t, fdm.crashed ({ cause, t, id } or null), fdm.chocks
```
- **The step**: the inputs and the mass are held over the step; RK4's four stages each evaluate aero + gear + gravity; then q
  is renormalised, −0 becomes +0 (a JSON round trip must give the same bits), a non-finite state throws, `gear.commit`
  runs once on the end state, `wind.step` once, and the end state is evaluated a fifth time for the snapshot, the limits
  and the events. `massProps` is called when the fuel numbers or the load change; when the CG moves inside the airframe,
  the airframe stays where it is: `pos_w += R_bn·Δcg` (in W) and `v_b += w_b × Δcg`.
- **The ground**: `ground.height(x, z)` (new in F7, h_m alone, the same bits as `at().h_m`) when the ground has it. Within
  `nearM` (twice the farthest contact from the S origin plus 10 m) of CG height `kin.gnd` is `ground.at()`; above it a
  level plane at that height (`surf`, `area` null), where the gear's own far shortcut applies anyway. `ground.at` has a
  fast path inside each airport's flat circle (`flat_r_m` − the difference step − 1 cm): `elev_ft` and `[0, 1, 0]`
  without the five terrain samples, the same bits as the full computation (`tests/sim/ground.test.mjs`).
- **sens()** (for `airdata.step`): `{ t, p_pa, T_k, rho, oat_c, palt_ft, msl_ft, agl_ft, tas_ms, alpha_rad, beta_rad, qc_pa,
  kcas, vs_ms, gs_ms, trk_deg, hdg_deg, pitch_deg, roll_deg, w_b, f_b, nz, horn, onGround, flaps_deg }`.
- **env()** (for `sys.step`): `{ t, x_m, z_m, msl_ft, agl_ft, alt_ft, palt_ft, tas_ms, tas_kt, gs_kt, vs_fpm, kcas, hdg_deg,
  trk_deg, pitch_deg, roll_deg, rho, oat_c, onGround, wind_dir, wind_kt, g_load, impact_g, crashed }`. `alt_ft` = `palt_ft`
  = the CG's pressure altitude with `wx` (F13 puts the ADC's lagged value there); `msl_ft` = the CG's height MSL;
  `agl_ft` = (agl_m + cg_s[2]) / FT, the height of the standing aircraft's ground plane: 0 parked; `kcas` of the true air.
  **There is no `ias_kt`**: the indicated airspeed is the air data's (F13). `wind_dir` / `wind_kt` = `wind.mean` at the CG's
  height (no gusts, no turbulence). `g_load` = nz = −f_b[2]/g0 (1 standing). `crashed` is a boolean here.
- **detail()**: `{ mass: { m, weight_lb, cg_in, cg_s, inEnvelope, overweight }, aero (AeroOut's numbers), gear (GearLoads),
  va_b, kcas, kias, crashed, chocks, flags }` for the debug overlay and the tests.
- **Limits and events** (ق91): the limits are compared in KCAS (`P.kcasFromKias` of the KIAS limit at the flap angle; the
  event carries the KIAS of the true air). `stall { side }` and `over_g` only in the air (no weight on wheels); the horn
  wherever the vane lifts. `over_g`: above `load.pos_flaps_up` / `load.pos_flaps_down`, below `load.neg_flaps_up` flaps up
  and below 0 flaps down (the IM gives no negative limit with flaps). `crash { cause: "structural", nz }`: nz above
  `limit.ultimate_factor` × the positive limit, or below that factor × `load.neg_flaps_up`. `touchdown` and `liftoff` get
  `kias`; a touchdown on a runway gets `airport`, `rwy` (the end whose heading is nearest the aircraft's), `x_from_thr_m`
  (along that end's heading from its threshold) and `cl_dev_m` (+ right of the centreline). Both are the **CG's** place at
  the step of the touchdown (review R1: the touching wheel is half the track off the centreline of a centred landing); the
  runway is the one under the touching wheel, else the one under the CG; `x_m`, `z_m` stay gear's, the wheel's contact
  patch. `bounds { x_m, z_m }` once on
  leaving. setState and restore set the flags without events (a teleport is not a transition).
- **Crash** (ق91): the first crash of a step is kept (`gear`'s in their order, then the structural one); the velocities are
  zeroed and `impact_g` = max(the step's longitudinal deceleration, |u before the step| / (h·g0)): the stop itself is the
  impact the ELT's switch feels. Later steps only advance `t`. A setState with any pose key clears `crashed` and
  `impact_g` and resets the gear.
- **setState** keys: `t, chocks, wx, load, fuel, ctl, eng, crashed` and the pose keys `pos_w, q, v_b, w_b, hdg_deg,
  pitch_deg, roll_deg, x_m, z_m, msl_m, onGround` (`onGround: true` = the static pose's tyres on the ground under the CG,
  velocities zero, wings level and pitch 0 unless the same partial gives `pitch_deg`, `roll_deg` or `q` (review R2: the last
  flight's attitude put the aircraft on the ramp banked and nose high, and it crashed at once); the heading stays unless
  given; the struts settle from there in about a second).
- **State** = `{ v: 1, t, pos_w, q, v_b, w_b, cg_s, chocks, crashed: null | { cause, t, id }, load, fuel, wx, ctl, eng,
  impact_g, flags: { horn, stalled, overspeed, flapOver, overG, inAir, bounds }, gear, wind }`; plain JSON; `restore`
  throws on another `v` and clears the pending events, unless `restore(o, { keepEvents: true })` (what a failed trim uses).
- **Chocks** (ق92): `setChocks(true)` holds every loaded wheel without a limit, and a lifted wheel while its tyre is below
  `gear.chock_h_m` (see «sim/gear.js»).
- **Cost** (Node 22 in this container, `tests/sim/fdm.test.mjs` prints it): about 44 µs per step parked on the ramp and 18 µs
  in the air; 120 steps per simulated second.

## Phase 4, F8: `sim/trim.js` and the test pilot (decisions ق93–ق95)
### `sim/trim.js` (ق93)
```js
trim(P, fdm, target, opts) → result     // the fdm is left in the trimmed state when ok, exactly as it was when not
// target = { kcas | kias | ktas, alt_ft (pressure altitude with the fdm's wx; required), vs_fpm | gamma_deg (default level),
//   bank_deg = 0 (a coordinated turn, right = right), hdg_deg = 0, x_m = 0, z_m = 0, flaps_deg = 0, load, fuel,
//   power: { thrust_n, torque_nm, rpm } held | { rpm } the propeller there | { throttle, mixture, mags } the engine's steady RPM
//          at each trial speed (sim/engine.js steadyRpm; mixture 0 = cut off: the windmilling propeller),
//   free = "power" (default: the RPM is solved) | "gamma" (default when power is given without a path: the flight path is
//          the answer) | "speed" (power given: the airspeed is the answer, level unless a path is given),
//   handsOff = true (elevator 0, ctl.trim solved) | false (the elevator solved, ctl.trim = target.trim, default 0) }
// opts = { engine (a createEngine(P) to reuse), maxIter = 40 }
// result = { ok, why, iterations, residual, state: { pos_w, q, v_b, w_b }, ctl, eng: { thrust_n, torque_nm, rpm }, kcas,
//   kias, ktas, alt_ft, msl_ft, vs_fpm, gamma_deg, alpha_deg, beta_deg, pitch_deg, roll_deg, turn_dps, nz, CL, CD,
//   stalled: { l, r }, horn }
```
- **Method**: Newton on the fdm's own `deriv`, so a trimmed state is steady in `sim/fdm.js` whatever the aerodynamics. The
  unknowns are α, β, θ, the turn rate ψ̇, the elevator (or the trim wheel), the aileron, the rudder, and the RPM (free
  "power") or the TAS (free "speed"). The residuals are the six body accelerations (the three translational ones
  relative to the air: `dv_b + w_b × wind_b`), the lateral specific force (the ball) and, unless free "gamma", the climb
  rate. A free "gamma" drops both the climb-rate residual and its unknown: θ settles
  where the forces balance. The Jacobian is by central differences; the step is solved by Gaussian elimination with
  partial pivoting, held inside a box and halved until the max-norm residual falls. A control past ±1 is clamped (aero
  clamps it anyway), and remembered for the failure message. Converged = every residual below 1e-7; 3 to 5 iterations,
  about 2 ms per trim (Node 22 here; about 0.3 ms of it is the engine check of free "power").
- **Turn**: constant body rates `w_b = ψ̇·[−sin θ, sin φ cos θ, cos φ cos θ]` with the ball centred; φ is the Euler bank.
  In a wind the turn is steady in the air mass: the air-relative velocity is constant, while the velocity over the ground
  keeps turning (`dv_b = −w_b × wind_b`, not 0; review R3: with `dv_b = 0` a 30° turn in 25 kt drifted 255 ft and 11 kt
  in 60 s hands off). Above the boundary layer (`wind.bl_top_ft` above the ground) the wind is the same all round the
  turn; inside it a climbing or descending trim balances the wind at the trim height only.
- **Wind**: the fdm's mean wind at that height (`wind.mean`), no gusts and no turbulence: every residual is
  `fdm.deriv(inp, { meanWind: true })`, so the turbulence and gust state of the fdm's wind change nothing in the trim and
  are left as they were (review R4: the trim balanced one frozen instant of the turbulence while it reported the mean air's
  α, β and KCAS). The trimmed fdm's `sens()` and `env()` show the air of the moment, turbulence included. `v_b` is over the
  ground.
- **The ground**: `ok: false` ("below the terrain's clearance") when the CG is within the farthest contact's reach of
  `ground.height(x_m, z_m)`. The IM's sea-level points are below every place in the world (lowest terrain 540 ft): give the
  fdm a ground far down, e.g. `{ at: () => ({ h_m: -2000, n_w: [0, 1, 0], surf: "paved", area: null }), height: () => -2000 }`.
- **What it leaves**: on success `fdm.setState({ ...state, ctl, eng })`, and the target's load and fuel stay in the fdm. The
  caller steps on with the same `ctl` and `eng` (the fdm holds both as state anyway). On failure `fdm.restore(saved, { keepEvents: true })`
  of the state before the call, load included, and the events still waiting to be drained stay. Misuse throws: no
  `alt_ft`, `free: "power"` with a power, another `free` without one, no speed when one is needed; a throw after the
  target's load or fuel went in restores the fdm the same way first (review R8: the load stayed behind and the pending
  events were lost).
- **Failures it reports** (`why`): not converged, a singular Jacobian (a control at its stop or a stall), no descent, a
  negative RPM, and in free "power" a flight the engine cannot give (review R6): `"beyond the engine: N RPM needed, full
  throttle gives M here"` (M = `rpm_full`: sim/engine.js `steadyRpm` at full throttle with the mixture lever of the most
  brake power, at the trim's air and TAS) or `"above engine.rpm_max: …"`. The result has `rpm_full` (null unless free
  "power") and, even when not ok, the `eng` the solver found, so a caller can bisect on it. When the iterations held a control at ±1 and the solver then gives up, `why` starts with that control:
  `"trim at its stop (1): no descent (the line search failed)"` (review R7: the old «past its travel» check could never
  fire, the control being clamped inside the loop). A trim that converges with a control exactly at ±1 is a real one. A stalled or horn state can converge (the stall search uses it): read `stalled`
  and `horn`.
- Tests: `tests/sim/trim.test.mjs`.
  - 18 cases converge: 65/90/120 KIAS flaps up, 70 flaps 10, 65 flaps 30 level and 80 flaps 30 down 400 fpm (level
    there needs more than full throttle at 2550 lb, R6), each at 2550 lb at the forward limit,
    the default load and 2400 lb near the aft limit. `deriv` is zero there, and the trim wheel moves with speed and CG the
    stable way.
  - Climb, glide, a held RPM, and turns at ±30° and 45° (turn rate g·tan φ/V within 2 %, the specific force exactly
    √(1 + (Vψ̇/g)²) g). Elevator mode. Same bits twice.
  - Failures restore the fdm.
  - 60 s hands off stays within 10 ft and 0.5 kt (level, flaps 30, a 20° turn, a full-throttle climb).
  - 60 s hands off start from an exact equilibrium: they check that the trim is steady, not that the aircraft is stable.
  - A 1 s pitch pulse: the pitch rate is down to a tenth in 2 s; the phugoid stays within 100 ft and 8 kt, and its envelope
    shrinks: every speed half-cycle up to 90 s (the one still running at the end included) is smaller than the one before,
    and the last full cycle is under 0.6 of the first (review R5: one sample at 90 s passed at a lucky phase). Printed:
    period 24.9 s (π√2·V/g = 21.5 s), amplitude ratio 0.70 per cycle.
  - The spiral mode (review R5): a 0.02 aileron pulse for 1 s at the 90 KIAS trim, then hands off; a least-squares line
    through ln|φ| from 20 to 80 s (one mode: within 0.15 of the line) gives the time to double. This model: **divergent,
    22.8 s** (bank 2.6 → 4.7 → 8.7 → 15.8° at 20/40/60/80 s). Printed only; F10 sets a bound (plan test 15). It is why the
    pulse window ends at 90 s: after about 95 s the speed change of the phugoid has excited the spiral, and the hands-off
    aircraft ends in a spiral dive (bank −47° and −995 ft after 280 s).


### The test pilot `tests/sim/lib/pilot.mjs` (ق94; a test helper, not a sim module)
```js
createPilot({ kcas, hdg_deg, bank_max_deg = 25, ff: { elevator, aileron, rudder }, rwy: { thr: [x, z], hdg_deg },
              flare_ft = 0, tau_s = 3 }) → pilot
pilot.step(h, fdm) → { elevator, aileron, rudder }   // reads fdm.sens() and fdm.env(); power, flaps, brakes are the caller's
pilot.set(partial)   // a new kcas / hdg_deg / rwy / ff ...; pitch_ref_deg resets the pitch reference; kcas resets the speed integral
pilot.flaring        // true once the flare law has taken over
```
- Pitch for speed: θ_cmd = θ_ref + 0.6·ΔV + 0.15·∫ΔV (deg, kt; θ_ref = the pitch at the first step), elevator = ff + 0.08·(θ_cmd
  − θ) − 1.0·q, θ_cmd within −15..20°. Bank for heading: φ_cmd = 1.5 × the heading error within ±bank_max, aileron = ff +
  0.04·(φ_cmd − φ) − 0.3·p. The ball in the air: rudder = ff − 0.15·f_y − 0.05·∫f_y. With `rwy` the heading command flies
  to the centreline (0.6° per metre off, within ±30°); on the ground: rudder = ff + 0.06·heading error − 0.08·offset −
  1.0·r. The flare below `flare_ft` AGL (ق122): the pitch follows the sink rate −max(60 fpm, (agl − 0.3 ft)/τ), capped
  1.5° under the tail strike; since review F2 the error leads with the vertical acceleration (KD_FL 0.15 s), the gains
  are KFL 0.02°/fpm and KFLI 0.02°/(fpm·s), the pitch rate is damped with KQ_FL 2.0 in the air in the flare, the
  attitude integral KTHI_FL is 0.04, and the elevator never goes forward of its value at the flare's start while in the
  air (no push); on the wheels after it the pitch is held. These gains are the method's, tuned by hand on this model;
  they are not aircraft numbers and are not rows. `serialize()` also carries the flare's last elevator, its floor and
  the last vertical speed (older saves restore with defaults).
- Tested in `tests/sim/trim.test.mjs`. From a 90 KIAS trim to heading 060 and 80 KIAS: within 0.5° and 0.5 kt after 90 s,
  wings level, ball centred, no events. An approach to runway 27 at 65 KIAS, flaps 30 and 500 fpm down, aimed 300 m past the
  threshold, idle and flare at 20 ft, brakes 0.6 on the wheels: one `touchdown` and no other event, on the mains, nose up,
  under `limit.sink_fps`, within 3 m of the centreline, stopped on the runway. The run prints the touchdown (this model,
  uncalibrated: main_l, 3.9 fps, 56 KIAS, 2.7° nose up, 321 m past the threshold, 0.1 m left, stopped 256 m later; before review R1 the place was the
  left wheel's patch and read 1.4 m left).

### The first, uncalibrated numbers (ق95)
`tests/sim/trim.test.mjs` prints them (`t.diagnostic`) next to the IM's rows. The asserts are loose sanity bounds, so F10
can move every coefficient without touching the test. Conditions: 2550 lb at the forward limit (41.0 in), full fuel, ISA,
a ground 2 km down (no ground effect).

| | the model now | the IM (row) |
|---|---|---|
| stall, flaps 0 / 10 / 30 (idle, elevator solved, the slowest steady glide with no stalled strip) | 52.7 / 50.5 / 47.1 KCAS | 53 / 51 / 48 (`stall.vs_kcas_flaps*`) |
| horn above the stall, flaps 0 / 10 / 30 | 7.3 / 6.5 / 5.6 kt | 5–10 (`stall.warning_margin`) |
| climb at 74 KIAS (`spd.vy_sl`), SL, full throttle full rich (2378 RPM) | 707 fpm | 730 (`perf.roc_sl`); the table `perf.max_roc_table` at 15 °C ≈ 729 |
| best glide (mixture cut off, the propeller windmilling at 462 RPM; 6000 ft, 1 kt steps) | 67 KIAS, 1.31 NM per 1000 ft (L/D 7.9) | 68 KIAS (`spd.best_glide`), about 1.5 read from a graph (`glide.nm_per_1000ft`) |
| cruise, all 19 rows of `perf.cruise_table` (level at the row's RPM and altitude) | +1.5 to +3.1 kt, mean +2.2 | 0 (the table is with speed fairings, IM p. ii) |
| maximum level speed at sea level (where the RPM level flight needs reaches `rpm_full`; review R6) | 135.3 KTAS at 2830 RPM, above `engine.rpm_max` 2700 | 126 kt (`spd.max_sl`, with speed fairings) |
| the fastest level flight at full throttle, 3000 ft, 2550 lb forward CG, flaps 30 / 20 / 10 (a probe, not in the test) | 70.5 / 90.1 / 110.7 KIAS | no published number |

The stall agreement is partly by construction: F4 set the ratios of `fdm.clmax_flaps` from these three speeds (ق84). The
rest came out of the geometry and the game values with no tuning.

## Phase 4, lane 1 (systems hook, calibration)
Step F9 (decisions ق96–ق98) as built. It adds to the sections above; where they differ, this wins.

### `fdm.env()` gains `crash_cause` (ق97)
- `crash_cause` = `fdm.crashed.cause` (`prop_strike`, `terrain`, `structural`, `gear_collapse`, `wingtip`, `belly`,
  `nose_over`), `null` without a crash. `crashed` stays the boolean. A `setState` with a pose clears both.
- `sim/systems.js` keeps the finite numbers and the booleans of an env, and now also `crash_cause` when it is a non-empty
  string (the only text it keeps). The loop (F13) hands `fdm.env()` over as it is.

### New outputs and inputs of `sim/systems.js`
- `out.eng.thrust_n`, `out.eng.torque_nm` (ق96): `engine.propThrust(rpm, tas_ms, rho)` and `engine.propTorque(...)` at this
  step's RPM and the env's `tas_ms` and `rho` (`RHO0` without a density), the same bits. `out.eng.rpm` as before. The FDM
  takes `eng = { thrust_n, torque_nm, rpm }` = these three; in the loop it reads the out of the previous systems step (one
  step, 1/120 s, late). Stopped: 0, 0, 0 standing; a stopped propeller in moving air gives its drag (negative thrust).
- `env.ap_trim` (ق96): the autopilot's trim servo, a rate command −1..1 (+ nose up; clamped; missing = 0). It moves
  `sw["ctl.trim"]` (= `out.trim`, the FDM's `ctl.trim`) at `ap_trim × sys.met_trim_rate` per second, stopping at the wheel's
  ends. It does not run, in this order of reasons, when: MET is commanded (`met`; MET wins and the AFCS disconnects the AP),
  the AP has no power (`power`), AP DISC / TRIM INT is held (`interrupt`), the trim motor failed (`trim_fail`, failure
  `afcs_trim`: PTRM, the AP stays on), the AFCS failed (`system`, failure `afcs_system`), the AP is off (`ap_off`), CWS is held
  (`cws`), or the AFCS says MET is not available (`unavailable`). Without the avionics the AP's power, on, DISC and CWS are
  read from the simple AP state (no `unavailable`).
- `out.autotrim = { cmd, rate, held }`: the command of this step, the rate the wheel moved at (1/s, + nose up) and the
  reason above, or `null` when it ran or had no command.
- ELT (ق97, changes ق68): the impact switch fires on the rising edge of `env.impact_g >= elt.auto_g` (state `eltG`, saved;
  a state without it takes it from the env it kept). The edge is used up in any mode, so RESET then AUTO over the same wreck
  (whose `impact_g` the FDM keeps) does not start it again; an impact after the env's `impact_g` fell below the threshold does.
  Real steps only (dt > 0), as before.
- A crash (ق97): `env.crash_cause` (or `env.crashed === true`, cause `"crash"`) stops the engine at the first real step
  that carries it, every cause, with the event `stop { reason: "crash", cause }` when the engine was turning. While the env
  carries the crash the engine cannot turn: no starter, no windmilling, `rpm` 0, `running` false (state `crash`, saved).
  It ends with the env's crash (the FDM's reset); the engine then starts normally. `out.crash = null | { cause }`.

### Constants (ق98)
- `sim/systems.js`, `sim/engine.js`, `site/v2/flight/modes.js`, `site/v2/flight/main.js`, `tools/flight/controls_expect.mjs`
  and `tools/flight/controls_check.mjs` import `KT` and `RHO0` from `sim/atmosphere.js`; `KT_MS = 0.514444` and
  `RHO0 = 1.225` are gone (tested by `tests/sim/systems_fdm.test.mjs`). Largest change of a probed number: relative 8.6e-7.

### Tests
`tests/sim/systems_fdm.test.mjs` (8 tests): the constants, the thrust and torque, a mini loop (FDM ↔ systems) holding the
air start's trimmed flight, the autotrim and its stops, the ELT once per crash, a prop strike, a terrain and a structural
crash from the FDM stopping the engine until `setState`.

### F10: calibration (ق99–ق104)
Step F10 as built: the free values solved, the plan's 23 targets tested.
- **`sim/engine.js`.** `eng.prop_ct` takes 3 or 4 coefficients: Ct = b0 + b1·J + b2·J² (+ b3·J³). `engine.Jz` (on the engine
  object) is the working curve's first positive zero (a scan in steps of 0.01 up to J = 5, then bisection); the engine throws
  unless b0 > 0, a zero exists below J = 5 and `eng.prop_ct_stop` ≤ 0. Below `Jz`, `propThrust(rpm, V, rho)` =
  rho·(b0·n²D⁴ + b1·n·V·D³ + b2·V²·D² + b3·V³·D/n) (n > 0 there); past it, or with n = 0, the ق99 branch. `ct(J)` the same.
  `prop_cp` unchanged, so every RPM and every generator output is unchanged.
- **`tools/flight/fdm_calibrate.mjs`** (Node, deterministic, about 3 s). `node tools/flight/fdm_calibrate.mjs` prints the
  solve; `--write` changes only the `value` of the existing rows `fdm.clmax_flaps`, `fdm.cd0_body`, `fdm.e_oswald`,
  `eng.prop_ct`, `gear.mu_brake`, `fdm.horn_alpha_deg`, `fdm.trim_elev_deg` (4 significant digits); `--check` exits 1 when
  a value would move by more than about one unit of the 4th digit; `--metrics` prints the measured targets as JSON. Its
  measurements are exported for the tests: `lab(json, over)` (the model with values replaced: P, AF, E, FWD/AFT loadings,
  a free-air fdm, the tail-strike pitch), `stallKcas`, `hornMargin`, `climb`, `vyVx`, `glide`, `cruiseErrors`, `vmax`,
  `takeoff(L, tempC, o)` and `landing(L, tempC, o)` (the test pilot; options `wind`, `aileron(kias)`, `wingLow`,
  `start_ft`, `trace`), `diffBrakeDeg`, `trimExtremes`, `calibrate`, `metrics`, `writeValues`.
- **Stages** (each a commit; stage 2+3 corrected after review R4, see below): (1) `fdm.clmax_flaps` from the stall KCAS; (2+3) one Newton on cd0, e and the cubic Ct through
  the fixed `Jz` (ق100), rounds with stage 1 until the rounded values stand; (4) `gear.mu_brake` from the landing roll,
  bounded below by the differential-brake turn (ق101); (5) `fdm.horn_alpha_deg` to the middle of the horn margin; (6)
  `fdm.trim_elev_deg` = the hands-off trim corners ÷ 0.8 (ق102).
- **`tests/sim/fdm_calibration.test.mjs`** (13 tests, about 15 s): rows 1–16, 18–20 and 22 with the plan's tolerances; rows
  17, 21, 23 and the value-free parts of 20 stay in aero/gear/fdm tests (a test checks they are there). Misses are asserted
  at their measured values within a tight bound (`MISS`, ق103). The spiral bound: divergent with a time to double ≥ 20 s
  (ق104).
- **For F12 (autopilot) and F13 (loop):** the trim wheel now spans [−7.696°, +12.44°] of elevator equivalent (hands-off trims
  use up to 80 % of it); full-power static thrust is about 1850 N at the static RPM (was about 2600) and grows a little with
  speed up to J ≈ 0.25; the top level speed at sea level is 126 KTAS at `engine.rpm_max`; the short-field liftoff comes at
  about 61 KIAS (tail-limited rotation, ق100); `gear.mu_brake` = 0.3387, so a pivot on one braked wheel needs a slow taxi.

### F10 after review (fixes R1–R7)
Where this differs from «F10: calibration» above, this wins.
- **Runs (R2, R3).** `takeoff()` and `landing()` keep every event they drain (`fdm.events()` empties the queue), so `events` and
  `tail_touched` are the run's. `landing()` is `ok` only for a real stop without a crash (a crash freezes the aircraft; its
  roll and total are `null`); its elevator after the touchdown is neutral for `LDG_NOSE_S` (1 s) then full back over
  `LDG_PULL_S` (0.5 s), options `elevWait_s`, `elevPull_s`. `landingErrors()` and `takeoffAccErrors()` throw on a failed run.
  `solveN` (exported) takes a step only when it lowers the scaled error, and throws when the result misses its tolerance;
  stage 1 throws the same way. So `--write` never writes a value that did not converge.
- **Stage 2+3 (R4).** Four unknowns: cd0, e and Ct = (Jz − J)(b (Jz + J) + c J²) (`ctFromFlat`; b1 = 0, so the static thrust
  is the curve's largest), on four targets in the air: the best-glide speed and ratio, the climb at 74 KIAS and the cruise
  rows' mean. `ctRise(k, Jz)` (exported) must be 0 (Ct never rises on [0, Jz]) or the stage throws. The takeoff acceleration
  to 51 KIAS is measured, not fitted. The later stages run on the rounded values that are written.
- **Stage 4 (R2, R1).** `gear.mu_brake` = the smallest 4-digit value in [0.05, 1] at which the short-field landings with
  the IM's technique stop without a crash and without a tail strike at the forward, middle (`lab().MID`: 2550 lb halfway
  between the CG limits) and aft CG at 0..40 °C (R1), the forward-CG rolls are on mean not longer than the IM's and the
  differential-brake turn reaches `gear.steer_brake_max_deg` − 0.5° (one bisection; `--check` keeps the file's value when
  it meets this and one unit of its last digit below does not). Now 0.4283: the CG-range landings bind (one digit lower
  the aft-CG landing at 40 °C touches its tail), so the roll is 14 % short of the IM's (row 14 is a MISS) and the total
  27 % short. Still crashing (TODO-VERIFY, to fix before F13): a landing from 300 ft (touchdown about 57 KIAS) at the
  middle and aft CG, and the yoke full back at the touchdown at every CG; a 4 s pull is safe. The cause is the lift gap
  of ق100 with `gear.hard_crash_n` (3000 N, a game value).
- **Constants (R7).** The tool takes `NM`, `FT`, `isaTempC` from `sim/atmosphere.js`; a test fails if it or its test file
  writes 6076, 0.0065, 0.514444, 1.225, 1852 or 0.3048.
- **Reproducible (R6).** Stages 1, 2+3 and 5 stop only when the next step would move every unknown by less than `SETTLE`
  (0.02) of its last written digit, or they throw «did not settle»; the stall KCAS is bisected 24 times (`STALL_HALVINGS`);
  `Jz` is the fixed `CT_JZ` = 1, and `eng.prop_ct` is written in its shape (b0 and b3 to 4 digits, b2 = −(b0 + b3) to 6);
  stage 6 always writes need ÷ 0.8. A calibration from the pre-F10 values or from a perturbed start writes the file's
  digits exactly. `fdm_calibration.test.mjs` spawns `fdm_calibrate.mjs --check` (about 4 s) and calibrates from a
  perturbed start (about 7 s).
- **Tests (R5).** The file header and the test names say which rows the calibrator fits (`[fitted: stage N]`: rows 1, 3,
  5, 10, 11's mean, 16's trim travel and 20's differential-brake turn); those only catch a drift. Row 18 is flown by the
  test pilot from wings level (speed by pitch, bank φ toward a heading 90° ahead, the ball by rudder, the banked trim's
  power). `fdm_calibration.test.mjs` now has 22 tests, about 40 s.
- **Values now:** cd0 0.02012, e 0.7381, `eng.prop_ct` [0.1105, 0, −0.16704, 0.05654]: static thrust 2806 N at 2319 RPM, full
  throttle 2621 / 2414 / 2295 / 2041 N at 20 / 40 / 51 / 74 kt (replaces «about 1850 N … grows a little» above);
  `fdm.trim_elev_deg` [7.701, 12.44] (the trim wheel spans [−7.701°, +12.44°]); `gear.mu_brake` 0.4283 (replaces 0.3387
  above).

## Phase 4, F12: `sim/autopilot.js` as built (ق105–ق107)
The servos of the GFC 700: what the pitch, roll and pitch-trim servos do with the flight director's commands. The mode
logic and the commands stay in `sim/afcs.js` (`sys.out.ap`); this module only moves the controls. Pure, imports only
`sim/atmosphere.js`.
```js
createAutopilot(P) → ap
ap.step(h, apOut, sens, ctl) → { elevator, aileron, ap_elev, ap_ail, ap_trim }
ap.state() → { engaged, pitch: { effort, integ }, roll: { effort, integ }, load, trim, trim_seen }   // tests, debug overlay
ap.serialize() → { v: 2, engaged, pitch: { x, i, c }, roll: { x, i, c }, load, trim, tp }  // plain JSON, no −0 (v 2: tp, R2)
ap.restore(o)   // throws on another v      ap.reset()
```
- **Reads.** `apOut` = `sys.out.ap`: `on`, `cws`, `trim_interrupt`, `cmd_pitch_deg`, `cmd_roll_deg`, `met.available`.
  `sens` = the last step's `fdm.sens()`: `pitch_deg`, `roll_deg`, `w_b`. `ctl.trim` (the wheel's stops, and how far it
  moved since the last engaged step) and `ctl.elevator` (the pilot's share of the elevator). Rows:
  `apsv.pitch_gains` and `apsv.roll_gains` ([per ° of error, per °·s, per °/s of the error's rate]), `apsv.rate`
  ([pitch, roll], effort per second), `apsv.authority` ([elevator, aileron], travel at full effort), `apsv.cmd_lead`
  ([pitch, roll], the part of the command's own rate in the rate term; new after review R3, right after `apsv.roll_gains`),
  `apsv.autotrim_thresh` (now a pair [start, stop]), `apsv.autotrim_tau_s` (new, right after it) and, read only,
  `afcs.cmd_rate_dps` (the most the command's own rate counts in the rate term), `fdm.trim_elev_deg` and
  `surf.elevator_deg` (aero.js's elevator mapping, for the held elevator below).
- **Outputs.** `elevator` / `aileron` ADD to the pilot's `ctl.elevator` / `ctl.aileron` (the loop sums, aero clamps the
  sum to −1..1). `ap_elev` / `ap_ail` = the servo effort −1..1 (+ nose up / right wing down) → `env.ap_elev` /
  `env.ap_ail`: the AFCS's ELE/AIL mistrim (`afcs.mistrim_frac` for `afcs.mistrim_s`) and the systems' PITCH TRIM
  (`sys.pitch_trim_annun`) read them. `ap_trim` ∈ {−1, 0, +1} → `env.ap_trim`.
- **The law (ق105).** Engaged = `on && !cws` with both commands present; otherwise every output is exactly 0 that same
  step and the state is cleared (the clutches open; engaging again starts from no effort). Per axis: u = Kp·e + I + Kd·ė,
  e = command − attitude (roll wrapped), ė = L·ċ − the Euler attitude rate, ċ the command's own rate (from the last step,
  within `afcs.cmd_rate_dps`), L = `apsv.cmd_lead` (pitch 0.75, roll 1), I += Ki·e·h held while u sits at a stop in e's
  direction; the effort follows u at most `apsv.rate` per second and never past ±1 (the clutch's torque); the surface gets
  effort × `apsv.authority`.
- **Why L < 1 on pitch (review R3).** The AFCS's vertical modes command θ + (γ_wanted − γ_measured) (`fromVs`: VS, ALT,
  ALTS, GS, GP, VPTH) or θ + k·ΔV (FLC), so there ċ ≈ θ̇ − γ̇ and ė ≈ −(1 − L)·θ̇ − L·γ̇ (γ̇ from the 1-s-lagged ADC VS). As
  first built (L = 1) the rate term damped no pitch at all in those modes, only the lagged flight path, and the pitch rows
  porpoised at ×1.4 (|VS| 150 fpm at 65 KIAS) and ×2 (250 fpm). With L = 0 the servo damps θ̇ alone and chases every
  pitch-rate gust near its rate limit: in light turbulence at 100 KIAS ALT held within 11–17 ft (|VS| up to 410 fpm,
  every gain set tried) against 3.1 ft, and Kd ≥ 0.5 chattered at 118 KIAS. L = 0.75 with the rows [0.2, 0.04, 0.2] keeps both: the rows ×0.5 to ×2
  (scaled together) hold ALT after a pull without porpoising or chattering (×3 chatters at 100–118 KIAS: the effort flips at
  its rate limit every step, about 0.004), and turbulence 1 is held within 3.2 ft. The roll commands come from heading,
  track or course, never from φ, so roll keeps L = 1.
- **The pitch servo holds the elevator while the trim moves (review R2).** aero.js adds the trim's angle to the
  control's, so each engaged step whose `ctl.trim` differs from the last engaged step's (`tp`; the autotrim, the hand wheel,
  whoever moved it) shifts the pitch effort and its integrator by the same amount, the one that keeps pilot + servo + trim
  on the same elevator angle through aero's mapping (exact, both slopes). A stiff servo does that: the surface stays, the
  load on the servo changes. It is not a servo motion, so `apsv.rate` does not limit it; the clutch (±1) does, and past it
  the surface moves with the trim. Before: each autotrim run moved the elevator at the trim's rate and the servo caught up
  only after the nose had moved (about 1.5° of pitch and 160 fpm per run).
- **Autotrim (ق106).** load = the pitch effort through a first-order lag of `apsv.autotrim_tau_s`. The trim servo starts
  the load's way when |load| > `apsv.autotrim_thresh[0]` and stops the step the effort itself falls below
  `apsv.autotrim_thresh[1]` or changes sign; the load then restarts from zero (a gust of the other sign right after a
  stop must last before the trim runs back). `ap_trim` is 0 while not engaged,
  with `trim_interrupt`, with `met.available === false` (trim or AFCS failure, no AP power, PFT not passed) and at the
  stop it would run into.
- **What F9 does with `env.ap_trim`** (this checkout's systems do not yet): move `ctl.trim` by
  `ap_trim × sys.met_trim_rate × h` within the wheel's travel — the MET's path and rate (`trim_cmd` has the same scale).
  The systems may gate it again on their own power and failure state.
- **The pitch gains are the outer loops' gains too.** In those modes the servo's pitch error is the flight-path (or speed)
  error, so the pitch rows are also the ALT/VS/FLC loops' gains. The tuned rows: pitch [0.2, 0.04, 0.2] with L 0.75 (the
  first build had [0.1, 0.04, 0.06] with L 1; its first idea, [0.3, 0.08, 0.15], porpoised at ±300 fpm), roll
  [0.1, 0.005, 0.08] (higher roll gains raise the HDG overshoot at 65 KIAS; ×0.5 to ×3 stayed stable).
- **The calm range for re-tuning (review R4).** Pitch Kp 0.14–0.28 and Ki 0.028–0.056 (0.7× to 1.4× the rows), Kd from
  Kp up to 0.28: its six vertices hold ALT after the 1-s pull at 65 (flaps 30, aft CG), 100 and 118 KIAS with |VS| 1–13 fpm
  15–25 s after and no chatter, and the test checks the rows lie inside it. Kd below Kp is outside it: Kd/Kp 0.5 at the
  top (Kp 0.28, Kd 0.14) porpoises at 97 / 132 fpm (Ki 0.028 / 0.056) at 65 KIAS. Calm is not every target: FLC's ±3 kt
  at 30 s rests mostly on Ki (Ki 0.028: 3.27–3.42 kt at the three vertices, a miss; Ki 0.056: 2.20–2.72 kt), and the rows
  ×0.5 (outside the range, calm too) settle FLC to 3.9 kt. The range first written (Kp 0.06–0.10, Ki 0.02–0.04, Kd
  0.04–0.10, with L = 1) was never flown at its corners: three of the eight still swung at 30–45 fpm.

### The mini loop `tests/sim/lib/miniloop.mjs` (a test helper of F12; deleted in F13, `sim/loop.js` replaced it; the record of F12)
```js
createMiniLoop({ P, sys, fdm, airdata, autopilot, engine?, arrays = {}, trimStandIn = true }) → loop
loop.step(h) → { servo, env }      loop.run(seconds, h = 1/120, each?) → steps
loop.servo / loop.env / loop.ad    loop.standIn = { torque, trim }   // steps that used each stand-in
```
- The order of «Later steps» `sim/loop.js` exactly: (1) `ctl = { ...sys.out.ctl, flaps_deg, trim }` (the chocks are the
  fdm's own state), (2) `autopilot.step(h, sys.out.ap, the last fdm.sens(), ctl)`, its `elevator` / `aileron` added,
  (3) `fdm.step(h, { ctl, eng, fuel })`, (4) `airdata.step(h, fdm.sens(), sys.out)`, (5) `env = { ...fdm.env(), ias_kt,
  vs_fpm, palt_ft, alt_ft (ADC), ap_elev, ap_ail, ap_trim, ...arrays }`, (6) `sys.step(h, env)`. A test with fakes checks it.
- Two stand-ins for F9, counted: `eng.torque_nm` from `engine.propTorque(rpm, tas, rho)` while `sys.out.eng.torque_nm`
  is not a number; and the autotrim: when `ap_trim ≠ 0` and `sys.step` left `out.trim` unchanged, the loop sets
  `ctl.trim` at `sys.met_trim_rate`. `tests/sim/autopilot.test.mjs` probes whether the systems move the trim themselves
  and then requires the trim stand-in count to be 0 (after F9) or to run (before). The probe and the stand-in test engage
  the AP first through `ap.key_ap` (F9 moves the trim only while the AP is engaged, `autotrimHeld` "ap_off"), and the
  probe's answer must agree with the presence of F9's `out.autotrim` (review R1: without the AP the probe read "no" after
  the merge and the trim-failed test failed on its own stand-in check).

### Tests, as built (`tests/sim/autopilot.test.mjs`, 24 tests, about 31 s; the numbers are printed with `t.diagnostic`)
Modes engaged through the real keys and switches (`ap.key_*`, `ap.cws`, `ap.disc`, the encoders, the PFD CDI softkey,
`nav.crs`), the systems in the air start, the fdm trimmed level at 4000 ft, 1/120 s.

| check | target | now (uncalibrated) |
|---|---|---|
| ROL after CWS in a 15° bank | ±1° | 0.11° |
| HDG 90° change, overshoot (100 KIAS / 65 KIAS flaps 30 aft CG) | ≤ 5° | −0.04° / 3.59° |
| ALT through those turns | ±20 ft | 2.0 / 2.4 ft |
| VS 700 fpm at full power (from 12 s after the key) | ±100 fpm | 5 fpm |
| ALTS → ALT 1000 ft up: overshoot, then hold | ±20 ft | 1.0 ft, 14.5 ft |
| FLC 75 kt from 107 KIAS cruise, full power (from 30 s) | ±3 kt | 2.92 kt (1.8 kt before R2: the trim runs' nose-up jolts helped the slow-down; the smallest margin) |
| VS +500 from 80 KIAS trimmed, full power: 3 autotrim runs (R2) | ±100 fpm from 8 s | 38 fpm (165 before R2) |
| ALT hold from 80 KIAS trimmed, full power, accelerating to 126 KIAS: 4 autotrim runs (R2) | ±20 ft, \|VS\| ≤ 100 fpm from 8 s | 7.7 ft, 35 fpm (171 fpm before R2) |
| NAV on the XDR VOR (NAV2), the course 20° off the bearing (needle at full scale): VOR armed in HDG, captured (30.4 s after the key); overshoot past the centre, then 30–60 s after the capture | captured; ≤ 0.5 dot | 0.00 dot, 0.21 dot |
| a 1-s yoke pull in ALT (65 KIAS flaps 30 aft / 118 KIAS): deviation, then \|VS\| 15–25 s after | ≤ 30 ft, ≤ 100 fpm | 8.1 / 17.6 ft, 1 / 4 fpm |
| the same pull at the calm range's six vertices, at 65 / 100 / 118 KIAS (R4) | \|VS\| ≤ 25 fpm, effort travel < 0.05/s in the last 5 s | 1–6 / 1–11 / 3–13 fpm, 0.000/s (the first-written range, L = 1: 45 fpm at [0.06, 0.04, 0.04]) |
| the same pull with the pitch rows ×0.5 and ×2 (R3) | \|VS\| ≤ 25 fpm, effort travel < 0.05/s in the last 5 s | ×0.5: 1 / 2 fpm; ×2: 3 / 6 fpm, 0.008/s at 118 KIAS (L = 1 at ×2: 251 fpm) |
| ALT in turbulence 1 at 100 KIAS, 60 s (R3) | ±8 ft, \|VS\| ≤ 150 fpm, effort travel ≤ 0.8 × rate limit | 3.2 ft, 87 fpm, 0.336/s (L = 0: 11.4 ft, 332 fpm) |
| trim failed, the wheel rolled half its range nose up in ALT | ELE DN, PTRM, PITCH TRIM | ELE DN and PITCH TRIM at 5.0 s, effort −0.52 (the held elevator takes the load at once, R2) |
| the same with the autotrim working | unloaded below the start threshold, no alert | effort −0.050 (the stop threshold) |

Also: AP DISC (outputs 0 from the press, TRIM INT while held, the AP stays off, the wheel still), the servo law alone
(rate and torque limits, no wind-up, the roll wrap, the rate term with a command that follows θ and with a roll command
that leads, the autotrim's gust immunity, hysteresis and gating; the elevator
held to 1e-9° through a trim run, a hand-wheel jump across the middle and back, and the clutch giving way past ±1),
serialize/restore bit for bit, and a deterministic closed loop in turbulence with a restored servo flying on.

### To re-check after the merge with F9 and after F10's calibration
1. With the systems' own autotrim the probe reads "yes", the trim stand-in count must be 0, and the "trim motor failed"
   test's working half must still unload the servo through the systems.
2. With `sys.out.eng.torque_nm` given, the torque stand-in count must be 0.
3. After F10 changes the aerodynamics, re-run this file: if the porpoising, HDG or VS tests fail, re-tune `apsv.*`
   inside the calm range above (R4) — never widen a target, and re-run the whole file: the range is about porpoising, not
   FLC. FLC (2.92 kt against 3) is the closest; its slow tail is the AFCS's FLC law with these gains, set mostly by the
   pitch Ki (keep it near 0.04 or higher: 0.028 misses, 0.056 gives 2.2–2.7 kt).
4. F13 replaces the mini loop in these tests by `sim/loop.js`. Done (ق112–ق113): the tests run on `sim/loop.js`, the
   stand-ins are gone (F9 gives the torque and moves the trim), and the numbers did not change, so `apsv.*` stayed.

Seen on the way, not F12's: full throttle in level flight runs the engine to 2750–2780 RPM at 124–127 KIAS, above
`engine.rpm_max` (2700; review R6's item). In ALT hold at 62–70 KIAS with the power fixed, light turbulence lets the
speed decay to 34–45 KIAS at the 15° pitch limit with 20–71 ft deviations: the AFCS has no underspeed protection and the
pilot owns the power.

## Phase 4, F13–F14: `sim/loop.js`, `sim/hook.js` and the page's loop as built (ق113–ق117)
This section wins over «Later steps» above where the two differ.

### `sim/loop.js` (F13, ق113; `setSys` and the env after `setState` in F14)
```js
import { createLoop, STEP, MAX_STEPS, MAX_FRAME } from "sim/loop.js";   // 1/120 s, 8 steps a frame, 0.25 s a frame
createLoop({ P, sys, fdm, airdata, autopilot, arrays? }) → loop
loop.step(h = STEP) → { env, servo, ad }     loop.advance(dt) → steps (the page's frame; 0 while paused)
loop.pause() / resume() / paused              loop.events(src?) → [{ ...event, src: "fdm" | "sys" }]
loop.setArrays({ traffic, radioMessages, messages, checklists })   // the page's four arrays, non-null keys only
loop.setState(partial)   // fdm.setState, airdata.reset, autopilot.reset; env, ad and servo dropped until the next step
loop.setChocks(on) / chocks      loop.setSys(s) / sys (a getter)      loop.env / servo / ad / t / steps
loop.serialize() → { v: 1, sys, fdm, airdata, autopilot }            loop.restore(o)
```
- One step, in this order: (1) `ctl = { ...sys.out.ctl, flaps_deg, trim }` (the chocks are the fdm's own state);
  (2) `servo = autopilot.step(h, sys.out.ap, fdm.sens(), ctl)`, its `elevator` / `aileron` added to the pilot's;
  (3) `fdm.step(h, { ctl, eng: { thrust_n, torque_nm, rpm }, fuel: { l_gal, r_gal } })` (the propeller and the fuel of the
  systems' last step: one step late, ق96); (4) `ad = airdata.step(h, fdm.sens(), sys.out)`; (5) `env = { ...fdm.env(),
  ias_kt, vs_fpm, palt_ft, alt_ft (the ADC's), ap_elev, ap_ail, ap_trim, ...arrays }`, its `trk_deg` the GPS's: the
  heading below `sys.gps_trk_min_kt` (1 kt, a game value) of ground speed (review F3: parked, the direction of the ~1e-5
  m/s velocity flipped between 0 and 180 and turned the MFD's track-up map); (6) `sys.step(h, env)`; then the
  step's events go to the queue (the fdm's first, then the systems'), at most 512 kept when nobody drains them.
- `loop.env` is a copy of the env handed to `sys.step` at the last step; before any step, and after `setState` or
  `restore` until the next step, it is `fdm.env()` (the same GPS track rule) with the arrays (no `ias_kt` then: the
  page's displays fall back on
  the flight model's CAS through the IM's table, ق116). `loop.ad` / `loop.servo` are null in those moments.
- `setSys(s)` keeps the old systems' pending events in the queue, then the next step drives the new object; the flight
  model, the air data and the servos go on (the page's variant switch; the hook's air start).
- `restore(o)` throws on another `v`, drops the restored systems' stale events and the whole queue, and sets `steps` to 0.
  After `sys.restore` the systems recompute their derived outputs (`refresh`), so `serialize()` right after a restore is
  not byte-equal to the snapshot; every step after it is the same bits as the run that made the snapshot.
- **Determinism (ق117):** the same bits within one JavaScript engine (the page twice, Node twice, a worker thread). Not
  across engines: Chromium 158's V8 and Node 22's V8 round `Math.cos`, `exp`, `atan2` and `asin` one ulp apart on some
  arguments (measured), so 600 steps from one snapshot differ by about 1e-14 (relative) between the page and Node. A
  replay that must be the same bits in both needs one engine, or the sim's own math functions (not done).
- Cost (Node 22): one step 155–190 µs with the avionics; a snapshot about 15 KB of JSON.
- Tests: `tests/sim/loop.test.mjs` (8 tests: the loop with fakes, a snapshot in the air restored into fresh parts, the
  chocks at run-up RPM, and the cold-to-shutdown flight run three times at once, ق114); `tests/sim/autopilot.test.mjs`
  runs on it (the mini loop is gone).

### `sim/hook.js` (F14, ق115)
```js
import { createSimHook } from "sim/hook.js";   // imports trim.js, engine.js, wind.js, atmosphere.js only
createSimHook({ P, loop, world, makeSys?, onSys? }) → hook
//   makeSys(start, env) → a new systems object of the page's variant ("cold" | "running" | "air"); onSys(sys) told after
hook.pause() / resume() / paused
hook.step(n = 1) → state()           // paused only (throws "pause() before step(n)"), 1 ≤ n ≤ 72000 (ten minutes)
hook.state() → { t, x_m, y_m, z_m, alt_ft, msl_ft, agl_ft, kias, kcas, ktas, gs_kt, vs_fpm, pitch, roll, hdg, trk,
  alpha_deg, beta_deg, p_dps, q_dps, r_dps, nz, slip, turn_dps, aoa, onGround, wheels: [{ id, load_n, comp_m }],
  flaps_deg, rpm, thrust_n, fuel_gal, mass_kg, cg_in, wind: { dir, kt }, horn, crashed, chocks, paused, steps, seed }
hook.setState(partial) → state()     hook.teleport(name | { airport, runway, at }) → state()
hook.trim(target) → trim result      hook.airStart() → trim result
hook.input({ yoke, pedals, throttle, mixture, flaps, trim, park, ...any sys.set id }) → sys.sw
hook.wind({ dir, kt, gust_kt, turb }) → wind.get()     hook.seed(n?) → the seed in use     hook.chocks(on?) → on
hook.events() → the fdm's events (drained)             hook.serialize() / restore(o) → the loop's
```
- `state()`: `alt_ft` is the ADC's pressure altitude (the fdm's until the first step), `msl_ft` the CG's height,
  `agl_ft` the airframe's ground datum above the ground (0 standing on the wheels: the CG is then 4.1 ft above the
  ramp), `kias` the ADC's, `vs_fpm` the true one, `hdg`/`trk` in 0..360 (`trk` = `loop.env`'s: the heading when still),
  `slip`/`turn_dps`/`aoa` the air data's (`aoa` 0 below `airdata.aoa_min_kt`),
  `fuel_gal` both tanks, `seed` the wind's.
- `setState(partial)`: `x_m`, `z_m`; one of `msl_ft`, `agl_ft` (msl = ground + agl − the CG's height above the datum),
  `alt_ft` (a pressure altitude, found by bisection in the fdm's weather); `hdg`, `pitch`, `roll`; one of `kias`, `kcas`,
  `ktas` (through the air, review F2: the true airspeed in the mean wind at the new place — `fdm.deriv`'s `wind_b`, no
  gusts or turbulence — along the level line of the body's x–z plane: no sideslip, no climb, so α = atan(tan θ / cos φ),
  the pitch with the wings level; near |bank| or |pitch| 90° along the body's x axis; `v_b` = that air velocity + the
  wind); `onGround`; `t`; `controls` (as `input`); `flaps` (the systems' flap motor runs there
  with the aircraft held, at most 20 s); `{ trimmed: true, ... }` is `trim()` (a failed trim throws there: `setState`
  answers with `state()`, which cannot say it failed). Ends with `loop.setState`.
- `trim(target)`: target as `sim/trim.js` (`kias` | `kcas` | `ktas`, `alt_ft`, `vs_fpm`, `bank`, `hdg`, `x_m`, `z_m`,
  `flaps`); the engine must run (an "air" start of the systems through `makeSys` when it does not); the chocks off; the
  throttle that gives the trim's RPM at the mixture in use (`engine.throttleAt`), the trim wheel, the yoke's roll and the
  rudder as the trim gives them, the pitch hands-off (a fallback to a held elevator when |trim| > 1); the parking brake
  off; the flaps; 5 s of the systems alone with the aircraft held (the RPM settles); then `loop.setState`. **A trim that
  fails changes nothing** (review F1): the air-start systems are made first but put in the loop (`loop.setSys`, `onSys`)
  only once the solver and the throttle both hold; the chocks come out only then; when the solver holds but no throttle
  gives its RPM at the mixture in use (`ok: false`, «no throttle gives N RPM at this mixture») the fdm is restored from
  the snapshot taken before (its pending events kept). `airStart()` is `trim(..., { air: true })`: the systems' air start
  even with the engine running, under the same rule.
- `airStart()`: `sys.air_start` [3000 ft, 100 KTAS, 2300 RPM] over the first airport, heading its first runway end's
  heading, level, hands-off. The trim needs 2223 RPM there (TODO-VERIFY: the row says 2300).
- Teleports: `ramp` (the first parking spot), `hold_XX` (the hold-short line of that runway end, facing the runway, the
  spinner tip on the line's holding-side edge — `hold_short.pos`, as `sim/markings.js` paints it — and the CG
  `cg.datum_x` + the CG's arm behind it: no part of the aircraft beyond the marking, AIM 2-3-5; review F5),
  `rwy_XX` (the threshold, on the centreline, heading the runway), `final_3nm_XX` (3 nm out on the ILS glide slope of
  that end, else its approach's glide path, else the PAPI standard; flaps `flaps.max_deg`, the middle of
  `spd.approach_flaps_full`, descending on the path), `downwind_XX` (the traffic side of that end, `sys.teleport_downwind`
  [900 m, 80 KIAS] — a game value — at the pattern altitude, abeam the threshold, heading the reciprocal),
  `cruise_3000` (= `airStart()`); the object form for another airport. On the ground: standing still — the throttle
  closed, the parking brake SET, the yoke and the pedals centred through `sys.set` (the levers move; review F5: after a
  trimmed flight the trim's throttle used to stay and the aircraft rolled 60 m in 10 s), the chocks, the flaps, the trim
  wheel and the engine as they were; in the air: trimmed (a failed trim throws «the trim failed (why); nothing changed»).
- `seed(n)`: a new turbulence sequence from that seed with the wind's settings kept; `seed()` reads it.
- Test: `tests/sim/hook.test.mjs` (7 tests, about 3 s).

### The flight page's loop (`site/v2/flight/main.js`, F14, ق116)
- The cockpit screen builds `sys` (cold, the page's variant, seed 1), `fdm = createFdm(P, { ground (one per page),
  world, seed: 1, wx: { qnh_inhg: the field's QNH, ref_m: the field's elevation }, state: the first parking spot, on the
  ground })` with the chocks in, `loop = createLoop({ ..., arrays: ARR })` (`ARR.checklists`: the MFD checklist file of a
  subscriber, through `loop.setArrays(ARR)`), and `hook = createSimHook({ P, loop, world, makeSys, onSys })`; `onSys`
  re-wires the modes, the displays and the cards to the new systems.
- The frame: `dt = min(since the last frame, MAX_FRAME)`; `n = loop.advance(dt)` (at most `MAX_STEPS` = 8 steps, 66.7 ms of
  flight: below 15 frames a second the flight runs slower than real time, review F4 of the free-flight core); `S.t = loop.t`;
  `toasts(loop.events("sys"))`; `modes.tick(dt)`; `rig.update(dt)`; `displays.tick(now, view())`; `cockpit.update(sys.sw,
  sys.out, …)`; `ui.update(sys)` when `n > 0`; a render when anything changed. The fdm's events stay in the queue for
  `__sim.events()` (nothing on the page reads them yet).
- `view()`: `air` = the ADC's IAS, TAS, vertical speed, OAT and pressure altitude (shown through the PFD's baro), the
  attitude, heading, ground speed and track from `loop.env` (the AHRS and the GPS; the track is the env's, the heading
  below `sys.gps_trk_min_kt` of ground speed: the page's own `TRK_MIN_KT` guard moved into `sim/loop.js`, so the MFD
  map and the AUX GPS page get the same track, review F3), the slip, turn rate and AoA from the air data; `sb` = the standby's
  IAS and pressure altitude (its own baro). Without air data (before the first step, after a teleport or a restore while
  paused) the env stands in, the IAS from the fdm's CAS through the IM's table. On the cockpit screen the paid modes
  «المحاكاة البسيطة» and «عروض الأعطال» still put their own `simView` over `air` and `sb`, as before; in free flight never
  (review F1 of the free-flight core: «Phase 5, core (free flight)», «Modes in flight»).
- The chocks stay in on the cockpit screen: the run-up, a mode or a failure never moves the aircraft. `__sim.chocks(false)`
  and the trim (the air start, the air teleports) take them out.
- `window.__flight.env` = `loop.env`; the parked environment on the start screen. `window.__flight.sys` follows the
  systems in use (`loop.sys`).
- `window.__sim` = the hook's methods on this loop; each call marks the screen dirty and updates the cards (`paused`,
  `state`, `events` and `serialize` only read). It throws while the start screen is open.
- Test: `tests/flight_sim_hook_test.js` (41 checks, about 17 s, in check.sh after `tests/flight_cockpit_test.js`).

## Phase 5, W0–W2: world standards, `sim/markings.js`, `sim/papi.js` as built (ق108–ق111)

### `data/world.json` additions (W0, ق108)
- `standards`: `{ note, docs, markings, papi }`. `docs` names the three FAA circulars read for it (AC 150/5340-1M with
  its change 1, AC 150/5340-30J, AC 150/5345-28H) with their faa.gov addresses. Every entry of `markings` and `papi` is
  `{ v, doc, ref, verified }`: the value, the circular's key in `docs` (or "قيمة لعبة" for a game value), the paragraph,
  table or figure, and whether it was read in that circular. Game entries are `verified: false`: `markings.glyphs`
  (the numeral strokes), `papi.iso_shape`, `papi.outside_cd`; one read entry is `verified: false` because the figure is
  ambiguous (`markings.hold_cl_gap_hold_ft`). Units are in the key's suffix (`_ft`, `_in`, `_min`, `_deg`, `_cd`, `_sm`).
- Each runway end: `marking` = "precision" | "nonprecision" | "visual" (the Table 2-1 category: precision where an ILS
  serves the end, non-precision where another instrument approach does, else visual) and `papi` = "L-880" | "L-881".
- Each airport: `structures: [{ id, kind: "tower" | "terminal" | "hangar", name_ar, pos: [x, z], hdg (the front faces this
  way), size_m: [width along the front, depth, height], source: "قيمة لعبة" }]`; the tower adds `cab_m: [w, d, h]` (the
  glass cab on top) and `eye_h_m` (the controllers' eye, for a tower view). A tower only where `towered` is true.
- Users that were there before (sim/nav.js, sim/ground.js, avionics, the MFD and PFD maps, tools/flight/controls_check,
  tools/legacy/c172_gen) ignore the new keys; the flight page bundles world.json, so it grows by about 15 KB unminified.
- Test: `tests/sim/world_std.test.mjs` (7 tests; the structures check exact footprints, review L3).

### `sim/markings.js` (W1, ق109)
Pure; imports `FT` from `./atmosphere.js` only. `std` = `world.standards`, its `markings` block, or the bare values.
- `runwayMarkings(rwy, std) → rect[]`: one runway of `airport.runways`, both ends.
- `taxiwayMarkings(apt, std) → rect[]`: the taxiway centerlines (cut at the runway edge, interrupted at the holding
  position marking; a centerline within 0.5 m of a threshold line counts as on it, review L2), the lead-on/lead-off lines of a taxiway meeting a runway away from its ends, and the Pattern A
  holding position markings at `apt.hold_short` (12-in lines where `apt.towered`, 6-in elsewhere).
- `rect = { kind, ref, c: [x, z], len_m, wid_m, hdg_deg, color }`: a flat rectangle on the ground (world frame, m), centred
  at `c`, `len_m` along `hdg_deg` (clockwise from north), `wid_m` across; `color` "white" | "yellow". Kinds: runway
  `threshold`, `designator`, `centerline`, `aiming`, `tdz`, `edge`; taxiway `taxi_cl`, `taxi_lead`, `hold`. `ref` = the
  runway end id ("27"), the runway id ("09/27") for whole-runway marks, or the taxiway id.
- `runwayLayout(rwy, std)`: the same in feet along each end (stations, stripe offsets, the centerline pattern
  `{ k, m, f, f_gap, fit, stripes }`, the designator text and box), for tests and charts. `fit` = "uniform" (the
  §2.4.5 rule, all three airports) | "short_gaps" | "centred" | "none": the fallbacks of a short runway (review L1, ق109):
  stripes at 80 ft with the gaps shortened to as little as 40 ft (200–213 and 320–347 ft of centerline), one 120 ft
  stripe in the middle (120–200 ft), no stripe under 80 ft. A runway whose two ends' markings leave no room for a
  centerline throws ("too short"): visual/visual under 240 ft, a threshold-marked end on either side adds 190 ft.
- Helpers: `thresholdStripes(wid_ft, M)`, `centerlinePattern(from_ft, to_ft, M)`, `designatorText(id)` (throws for letters
  and a lone "1"), `stdValues(block)`, `rectCorners(rect, inset_m)`.
- XSDR as built: 12 threshold stripes, 11 designator strokes ("9", "27"), 23 centerline stripes 3 ft wide (10 full from
  each end, 3 shortened ×0.794 in the middle), 4 aiming bars, 10 touchdown zone bars at 27 (3 pairs at 520 ft, 2 at
  1,520 ft), 2 edge stripes; 8 taxiway centerline pieces, 18 lead-line pieces (at A2), 48 hold-marking pieces. 136
  rectangles. XNKL 75, XJBL 69.
- Test: `tests/sim/markings.test.mjs` (15 tests, two from review L1 and L2; every corner of every rectangle on paved ground by `sim/ground.js`).

### `sim/papi.js` (W2, ق110, ق111)
Pure; imports `FT` from `./atmosphere.js` only.
- `papiSite(world, aptIdent, endId, std) → site`: `{ apt, end, type, side: "L", path_deg, d_ft, rrp: "ils" | "gp" | "tch",
  tch_ft, lowest_tch_ft, land_hdg_deg, out: [x, z], elev_m, units: [{ id, pos_w: [x, y, z], base_w: [x, y, z], aim_deg }] }`.
  `units[0]` (id 1) is nearest the runway; `pos_w` is the beam centre, i.e. the lens centre (y = runway elevation MSL +
  `beam_h_ft`, m); `base_w` the ground straight under it (the airport's flat elevation; review L4); `out` points from
  the units out along the approach. `papiSites(world, std)` gives all six.
- `papiLights(eye_w, site, std, { mode }) → [{ id, colour: "white" | "red" | "pink" | "dark", white, cd, intensity }]`, one per
  unit in `site.units` order; `eye_w = [x, y, z]` m (y MSL); `white` = 0…1 (pink between, inside the transition band);
  `cd` candela toward the eye (0 = dark); `intensity = cd / 30,000`. `eye_w`, `pos_w` and `base_w` are all in the world
  frame (x east, y up MSL, z south, m), the frame of the FDM state and `sim/nav.js`. `mode`: "day" | "night_high" (20 %) | "night_low" (5 %).
- `papiReading(lights) → "2W2R"` and the like (a pink unit counts as the colour it is nearer).
- As built: XSDR 27 (ILS) and 09 (RNAV gp) at 954.07 / 954.06 ft, aims 3°30', 3°10', 2°50', 2°30'; XNKL 05 at 954.06 ft
  (L-881, 3°15', 2°45'); XNKL 23, XJBL 15/33 at D1 = 832.75 ft. Units 50 ft from the edge, 30 ft apart, on the left.
- Test: `tests/sim/papi.test.mjs` (9 tests; the ILS 27 readings are checked against `nav.loc`; `base_w` and the eye's frame, review L4).

### For the world renderer (W3–W5)
- Paint: call `runwayMarkings` per runway and `taxiwayMarkings` per airport once at load; merge all rectangles of one
  colour into one flat `BufferGeometry` (two triangles each, `rectCorners(r)` gives the corners in order), a few
  centimetres above the pavement with `polygonOffset`, one draw call per colour per airport. Every rectangle lies on paved
  ground (tested), so the ground height is the airport's flat elevation (`ground.height(x, z)`).
- PAPI (review L4): one housing per unit standing on `site.units[i].base_w` (on the ground, not centred on `pos_w`;
  ≤ 40 in high, `papi.unit_h_max_in`, international orange, `papi.housing_color`; the shape is not in the circular, a
  game drawing), its front facing `out`; the light (a sprite or point light) on the housing's lens. Each frame colour
  it from `papiLights(eyeWorld, site, std)`: `white` mixes the white and red, `intensity` scales it (0: not drawn);
  nothing is drawn behind the units. `papi.range_sm` gives the visual range by day / night for fading.
  - `pos_w` is the beam centre the colours are measured from. With `beam_h_ft = 0` it is on the grass (`base_w`): the
    circular puts the beam plane within 1 ft of the runway centreline elevation (§7.5.4.7.4 item 2), and a real pad is
    graded below it by the runway's transverse slope, which this flat world does not have. So the drawn lens stands
    the housing's lens height (under 1 m) above `pos_w`. That moves the dot, never its colour: do not move `pos_w` and
    do not measure from the drawn lens.
  - `eyeWorld` is the camera's world position (x east, y MSL, z south, m). Under the floating origin of W3 that is the
    scene position plus the origin offset, never the rebased scene position (a rebased eye reads wrong: tested).
- Markings: the rectangles' `c` are world-frame too; the renderer subtracts the floating origin when it builds the
  geometry.
- Structures: boxes from `airport.structures` (front faces `hdg`), the tower with its cab; their places and sizes are
  game values and stay clear of every paved area (tested on the whole footprint: exact distance from every runway
  rectangle, taxiway capsule, ramp polygon and other box, at least 10.9 m today; review L3).
- Runway end ids with letters or a lone "1" throw in `designatorText`: a new runway needs its glyphs first.

## Phase 5, lane 1 (landing, controls, UI fixes)
Where this differs from the F10 and test-pilot sections above, this wins.

### Wing incidence calibrated, stage 0 (L1a, ق119)
- `sim/airframe.js` turns each wing strip by the drawn incidence (`wing.incidence_root_deg` → `wing.incidence_tip_deg`,
  still 1.5° → −1.5°, estimates; `site/v2/viewer/model.js` draws them) plus `fdm.wing_incidence_add_deg`, a calibrated
  game value (+2.679°, so 4.179° → 1.179° in the flight model). Stage 0 bisects it (40 halvings in [−2°, 6°]) so the
  level flight on the wheels at
  the IM's short-field liftoff (`spd.short_liftoff` KIAS → KCAS, flaps 10, the forward CG, full throttle at the quasi-steady
  RPM) is at the rotation pitch, `tailStrike_deg − ROT_MARGIN_DEG` (7.29°). Each calibration round runs stage 0, 1, then
  2+3; the rounds stop when the rounded values of the first five free rows stand and the incidence moved less than `SETTLE`
  of its last digit. `--write` now also writes this row (`FREE` starts with it).
- New exports of `tools/flight/fdm_calibrate.mjs`: `levelOnWheels(L, load, flaps, kcas, eng)` → `{ ok, pitch, elevator,
  stalled }` (a Newton on pitch and elevator through `fdm.deriv` over flat ground at sea level ISA, the tyres on the fully
  extended struts `WHEEL_CLEAR_M` = 1 mm up; `ok` needs |elevator| ≤ 1), `liftoffPitch(L)` and `stage0(json, cur, log)`.
- `trimExtremes`: the flaps-30 corner at `spd.vfe_full` (aft CG) is flown at idle, at full throttle (the strongest
  slipstream) and in the −400 fpm descent at `F30_DESCENT_ALT_FT` = 2000 ft (2456 RPM). At 3000 ft that descent needs
  2496 RPM and full throttle gives 2489 (full throttle descends 510 fpm there): a 0.3 % margin, not a rule (review F4).
  The idle corner (−9.05°) sets the nose-down end, so `fdm.trim_elev_deg` did not move. `fdm_calibration.test.mjs`
  row 16 checks the case is in and trims, and that at 3000 ft the descent is within 1 % of full throttle.
- `lab().MID` is the front and rear seats at 2550 lb halfway between the CG limits; `loadingFor` throws on a negative
  station load (ق121).

### Landing, crash rule and the test pilot's flare (L1a, ق120, ق122)
- `gear.hard_crash_n` is gone. A tail contact gives `tail_strike { pitch_deg, sink_fps }`; `crash { cause: "structural" }`
  only when the tail's first touch is faster than `limit.sink_fps` (8.6 ft/s, AC 23-19A's landing-gear design sink speed;
  a game rule, ق120). The other crashes are unchanged (`terrain` > `limit.sink_crash_fps`, `gear_collapse`,
  `prop_strike`, `wingtip`, `nose_over`).
- `landing(L, tempC, o)`: a stabilised approach at the trim's power (the throttle whose steady RPM is the trim's) on the 3°
  path down to `IDLE_FT` (50 ft), then idle; the flare from `o.flare_ft ?? FLARE_FT` (20 ft) with `o.tau_s ?? FLARE_TAU_S`
  (2 s). Options as before, plus `flare_ft`, `tau_s`.
- `tests/sim/lib/pilot.mjs` exports `tailStrikeDeg(af)` (the same formula as `lab()`). The flare below `flare_ft`: the sink
  command is `max(60 fpm, (agl − 0.3 ft)/τ × 60)`, turned into a pitch command `θ_flare + 0.04·err + 0.02·∫err` (deg, fpm),
  capped at `tailStrikeDeg − 1.5°`; the attitude loop adds `0.05·∫(θ_cmd − θ)` while flaring in the air and unsaturated,
  held on the wheels. `pilot.set({ kcas })` is bumpless (the speed integral is moved into the pitch reference before it
  resets). `serialize()` carries the two new states (`iT`, `thLand`).
- The cold flight (`tests/sim/lib/cold_flight.mjs`) slews every speed change at `SLOW_KT_S` = 1 kt/s and flares from
  20 ft with τ = 3 s; `loop.test.mjs` allows `stall_horn` only from the flare to 3 s after the touchdown.

### Autopilot: the VS entry (L1a, ق123)
- `sim/autopilot.js` reads `out.ap.vert.active`, and `sens.nz` and `sens.tas_ms`. Only while the vertical mode is `VS`:
  the pitch servo's rate term becomes `L·ċ − θ̇ − apsv.vs_path_damp · γ̇` with γ̇ = (G0/V)(nz·cos φ − cos θ) in deg/s
  (V = max(tas, 20 m/s)), and its integrator adds only while |e| ≤ `apsv.vs_int_band_deg`. Both are game rows (0.5,
  0.5°). Every other mode, and the servo with no `vert`, is bit for bit as before.
- γ̇ goes through a first-order lag of `apsv.vs_path_tau_s` (0.5 s, game row; review F3): it starts at the raw value on
  the first VS step and is dropped (null) outside VS. Its value `gf` is in `serialize()` (version 3); `restore()` also
  takes a version-2 object (no `gf`: the lag starts again). Light turbulence (level 1, 100 KIAS): the pitch servo's
  effort travel stays ≤ 0.8 × `apsv.rate` in VS +500 at full power (0.291/s) and VS −500 at cruise power (0.294/s), was
  0.471/0.472 with the raw nz. MISS, recorded: VS −700 at idle 0.467/s (the aircraft slows to 68–90 KIAS; with the
  path term at 0 the travel is the same, so the lag is not the cause).
- Tested in `tests/sim/autopilot.test.mjs`: from the key press the VS never passes the selected value by more than
  100 fpm (700 fpm at full power: +11 with the F3 lag, +26 before it, was +219; five more conditions −7 to +51, were
  +113 to +269), and it stays within
  50 fpm from 12 s on. ALT, FLC, HDG, NAV, the gain-margin and turbulence tests are unchanged.

### Landings test (L1a, ق124)
- `landing(L, tempC, o)` also takes `o.post(ctl, t_s, fdm)`, called every step on the wheels after the IM's roll
  controls (so it overrides them), and returns `event_list` (the fdm's event objects, with `t`) and `pitch_max_deg`.
  `o.trace(f, ctl, touched)` is called every `o.every` steps (120 by default: once a second).
  Nothing else in the calibrator changed; `--check` gives the same values.
- `tests/sim/landings.test.mjs` (about 9 s): clean = stopped, mains first, sink < `limit.sink_fps`, no tail strike, no
  event but `touchdown` and `stall_horn`. Clean: 50 and 300 ft × FWD/MID/AFT × 0/20/40 °C (touchdown 41–48 KIAS,
  2–7° pitch); the flare over τ 2/3/4 s from 20 ft (short-field roll) and 15 ft (normal roll: elevator 0, flaps 30,
  brake 0.3). A late flare from 10 ft (normal roll) over the whole grid: no crash, no tail strike, no event but the
  touchdown, the horn and `hard_landing`; its envelope recorded (review F1: 2.8–9.1 ft/s, nose first at AFT 0 °C, hard at
  FWD 40 °C; with review F2's damped flare 5.2–10.9 ft/s, no nose-first, hard at FWD 20/40, MID 20/40 and AFT 40 °C).
  The flare's shape (review F2, 36 landings: the 50-ft grid, the late grid and the flare grid, every step): the
  elevator never forward of its value at the flare's start in the air, and at most one reversal of the pitch's trend
  over 0.5°. The hold-off's limit (MISS, ق122): level flight 1 mm over the runway at flaps 30 and idle needs more pitch
  than the tail strike below 50.80 / 50.35 / 48.44 KCAS at FWD / MID / AFT (the flaps-30 stall is 48 KCAS), and more
  than the pilot's landing attitude below 52.99 / 52.53 / 50.55 KCAS (`levelOnWheels`, ±0.1 kt). Crash: a stall 10 and
  15 ft up (8°, 35 kt), a −6°/70 kt/17 ft/s nose-first drop. Recorded misses, asserted at today's values: full back at
  the touchdown (tail strike 8.5–10°, under `limit.sink_fps`, no crash; held with flaps 30 and no brakes: wingtip
  crashes at AFT 0, 20 and 40 °C exactly; AFT 20 and 40 before review F2), the 15-ft flare at AFT 20 °C with the short-field roll (a scrape > 1.5 s after the touchdown,
  8.5–9.2°), and a nose-first 14 ft/s drop (`hard_landing`, no crash).

### Flight controls and settings (L1b, ق125–ق127)
Two new modules for the flight screen, NOT wired into `main.js` yet (the core step does it after the merge). Both are plain ES
modules with no import of their own; `main.js` passes them `P`, `CONTROLS` and the systems.

**`site/v2/flight/settings.js`** (ق125). Key `SETTINGS_KEY = "birjis-flight-settings"`, `SETTINGS_V = 1`.
- `DEFAULTS = { v: 1, hand: "right", overlay: true, yokeSens: "normal", invertPitch: false, autoRudder: true, gamepad: true,
  pads: {}, volume: 0.8, muted: false, quality: "auto" }`; `CHOICES = { hand: ["right","left"], yokeSens: ["low","normal","high"],
  quality: ["auto","low","high"] }`; `pads` = `{ [gamepad id ≤ 120 chars]: { pitch, roll, rudder, throttle: axis 0..15 or −1 } }`,
  at most `PADS_MAX` = 8 devices.
- Pure: `sanitize(obj) → { settings, bad }`, `parseSettings(text) → { settings, state: "absent"|"ok"|"fixed"|"corrupt"|"other",
  extra, bad }` ("other" = a `v` that is not 1), `mergeSettings(cur, patch)` (a bad field of the patch keeps the current value),
  `serialize(settings, extra)`.
- `createSettings({ storage, key }) → { state, bad, readOnly, saved, written, get(), set(patch), reset(), onChange(fn) →
  unsubscribe }`; `storage` = `{ get(key) → string|null, set(key, text) → bool }`, by default localStorage behind try/catch. It
  never writes on load; `set`/`reset` write the whole object (plus the stored v:1 object's unknown fields) and call the
  `onChange` listeners. A corrupt value (not JSON, not an object) is ignored and stays untouched until the user changes a
  setting, which writes over it. An other-version value (`state` "other": an object whose `v` is not 1, a newer game's or not
  ours) is `readOnly` (review F5): `set`/`reset` change the session's settings and tell the listeners but never write, and
  `saved` stays false. `saved` = whether the last write reached the storage (false after a failed write: the settings live for
  this session only); `written` = a write was tried. No other key is read or written.
- `settingsNote(store) → "other" | "unsaved" | null`: the form's note (shown from the start for "other": «الإعدادات المحفوظة في
  هذا المتصفح من نسخة أخرى من اللعبة، فلن نكتب فوقها…»; "unsaved" after a write that failed).
- `settingsForm(root, store, { onClose }) → { el, destroy() }`: `<form class="fl-set fl-ui" dir="rtl">`, every change is
  `store.set`. Inside a card it flows; as a direct child of `.fl-dock` it fills the dock and scrolls (flight.css).
- Not consumed yet: `volume`, `muted` (for `audio.js`) and `quality` (for the renderer).

**`site/v2/flight/controls.js`** (ق126, ق127).
- `createControls(opts) → api`, `opts = { root, dock, P, controls, sys, settings, set, onPause, onCamera, onSheet, keyTarget,
  gamepads }`:
  `root` = `.fl-stage` (the overlay `.fl-ctl.fl-ui` is appended to it: main.js's head look already ignores `.fl-ui`); `dock` =
  `.fl-dock` (the mixture sheet `.fl-ctl-sheet.fl-ui` opens there); `P` = `makeParams(VALUES)` (reads the `input.*` rows);
  `controls` = `data/cockpit-controls.json` (throws if `yoke`, `pedals`, `throttle`, `mixture`, `flaps`, `trim` or
  `parking_brake` is missing); `sys` = a getter `() => S.sys` (the systems change with the panel variant); `settings` = a
  `createSettings()` store (followed through `onChange`) or a plain object; `set(id, v)` = the page's `input("set", id, v)`
  (default `sys().set`); `onPause()`, `onCamera()` = the P / C keys and the gamepad's Start / Y; `onSheet(open)` = the page closes
  its card when the sheet opens; `keyTarget` = `window`; `gamepads` = `() => navigator.getGamepads()`.
- `api`: `el`, `model`, `tick(dt, { onGround, slip })` (call once per frame BEFORE `loop.advance`, with `loop.env.onGround` and the
  air data's `slip` in ball widths; returns the sets it made; the page passes dt 0 while the flight is paused, review F2: the
  springs, the key ramps, the throttle and trim rates and the auto-rudder's integrator then hold and nothing is written, while a
  drag and a gamepad's press still act), `enable(on)` (off = hidden and every held input let go: use it
  outside free flight, e.g. while a quiz or a sheet of `ui.js` owns the screen), `enabled`, `show(on)` / `shown` (the «أدوات»
  toggle), `setSettings(s)`, `openSheet()`, `closeSheet()`, `sheet`, `zones()` → `[{ zone, x, y, w, h }]` in the root's CSS px
  (the overlay's controls; `hits.js` could plan its buttons around them), `state()` (the model's), `destroy()`.
- Every output is `set(id, v)` on `yoke` [pitch + pull, roll + right], `pedals` [rudder + right, brake L, brake R],
  `throttle`, `mixture`, `flaps` (a position of `flaps.positions`), `trim` (+ nose up), `parking_brake` ("OFF"/"SET"). A value is
  written only when it moved more than `OUT_EPS` (0.002); the yoke and pedals are written only after the player (or the
  auto-rudder) moved them, so a set from a cockpit sheet or the hook stays.
- The rest (review F6): a yoke or rudder that someone else set (the hook's trim: the trimmed flight's aileron, elevator and
  rudder; a cockpit sheet; a teleport's centring) while the player holds nothing of it (no pad drag or lock, the pad and the
  keys at 0, no stick deflection) becomes the rest, without a write. The pad, the keys and the stick add `curve(deflection)` to
  it (clamped to −1..1), the strip adds its drag, and the springs end exactly on it (a write when the command reaches the rest
  exactly). The auto-rudder holds the part beyond the rudder's rest (`cur` = the rudder now − the rest) and restarts at an
  adoption. With a rest of 0 every number is as before. On the wheels the rudder's rest goes to 0 (ق215, Phase 7 below).
- The pure model, `createInputModel({ P, controls, settings }) → { travel, rates, settings, setSettings(s), pointer(zone, phase,
  { dx, dy, size }, sw), button(name, down, sw), lock(on), locked, key(code, down, mods, sw) → { sets, action, handled },
  releaseAll(), tick(dt, { sw, onGround, slip, gp }) → { sets, action }, state() }`: zones `yoke`, `rudder`, `throttle`, `trim`;
  phases `start`, `move`, `end`; buttons `brakeL`, `brakeR`, `brakes`, `trimDn`, `trimUp`, `flapsUp`, `flapsDn`, `park`; every
  method returns `[[id, v], ...]`. Helpers: `curve`, `sensExpo`, `springTo`, `keyAxis`, `padDeflect`, `dragTo`, `detentNext`,
  `repeatDue`, `autoRudder`, `placement`, `keyAction`, `KEY_CODES`, `readGamepad`, `GP_STD`, `controlTravel`.
- New value rows (game values, after the last `hobbs.` row): `input.yoke_key_rate` 2, `input.rudder_key_rate` 2 (1/s),
  `input.spring_tau_s` 0.12 s, `input.throttle_key_rate` 0.5, `input.trim_key_rate` 0.25 (1/s), `input.yoke_expo`
  [0.6, 0.3, 0] (low/normal/high), `input.auto_rudder_k` [0.3, 0.1] (per ball width, and per ball width·s), `input.auto_rudder_max`
  0.5. `tests/sim/params.test.mjs` has `input.` among the game prefixes.
- CSS: the section «the flight controls» at the end of `site/v2/flight/flight.css` (also the sheet and `.fl-set`). `.fl-ctl` is
  `position:absolute; inset:0; z-index:3` in the stage (above `.fl-hitlayer`, z 1) and a size container `fl-ctl`; a stage
  narrower than 480 px puts the rudder strip across the bottom.

**For the core step (main.js), measured on the harness, not done here:**
- `ui.js`'s sheet is `position:fixed` at the bottom with `z-index:40`: over a phone's stage it covers the overlay's bottom row.
  In flight, open it in the dock (like the card, ق57) or `enable(false)` the controls while it is open.
- Moving the yoke changes the 3D yoke every frame, so `yokeSig` relays out the hit buttons every frame while the pad is held.
- The overlay covers some hit buttons' centres at the edges (844x390: 7 of 19, the yoke, the pedals, the yoke switches, the fuel
  shutoff and trim wheel; 390x844: 4 of 15; 1280x800: 1 of 40). None in the middle third above the rudder strip.

### Picture-board fixes (L1c, no new decision)
The issues the picture boards' curators found. Each fix has a check that fails on the build before it
(`FLIGHT_SITE=<dir>` serves another build to the browser test; `SITE_DIR=<dir>` to `check:cessna3d`).
- **Latin inside Arabic (`ui.js`).** `bidi(text)` returns escaped HTML with each Latin run in a `<bdi>` (its first strong
  letter makes it LTR), the brackets that enclose a run whole inside it; runs up to 24 characters get `class="fl-nw"` and never break
  (`:where(bdi.fl-nw){white-space:nowrap}`, page-wide). `factHTML(text)` = `factTxt` (plain, as before: the controls
  table is built from it) + `bidi`. Used by the card (title, `fn_ar`, note, description, «اقرأ عنه», needs_review chips),
  the sheets (titles, tiles, pick buttons, states, push hints, zoom labels), the MFD checklist panel and `modes.js`
  (quiz question and feedback, checklist phase, steps, failure and intro texts). Text beside a `<bdi>` in a flex box
  sits in one `<span>` (a flex container drops the space before an isolate). An `<option>` takes LRI…PDI (U+2066,
  U+2069) instead: the panel selector shows «2023+», the stored values are unchanged.
- **Words.** «لا كهرباء» is «الكهرباء مقطوعة» everywhere (ui.js `NO_PWR`, `NO_PWR_UNIT`, `NO_PWR_TURN`, modes.js, the
  generator inputs); the controls data says «شاشة PFD» / «شاشة MFD» / «موقع GPS», never «الـ» + Latin
  (`tests/sim/controls.test.mjs`). «اقرأ عنه: <name>» always names its part. A near-sheet tile without a printed legend
  leads with its Arabic name (`data-nolabel`), never the English name.
- **Toast (`ui.toast(parts, ms)`).** A part is a string, `{ ltr: text }` (one isolate) or `{ ltr: [names] }` (one LTR
  isolate `bdi.fl-list` holding the names joined by a Latin «, », which may wrap); an empty `parts` hides the toast.
  main.js `toasts(events)` keeps the toast on show (`told = { msgs, names, until }`): an `annun` event that goes off
  removes its name, and the toast goes when nothing is left (the start toast no longer keeps «OIL PRESSURE» and
  «LOW VOLTS» after the engine runs).
- **Sim and failure modes (`modes.js`).** `ENGINE_OFF_ANNUN` and `engineOffHint(sys)`: with a display powered and the
  engine not running, one line in our words says the red OIL PRESSURE / LOW VOLTS / LOW VACUUM shown are expected (the
  names on, in an isolate). `simHints` returns it while the screens fly; `failHints` appends it.
- **Mode texts.** Unchanged: subscriber texts only from `/api/cockpit/1`; with the server silent, the callout
  «نصوص هذا الوضع للمشتركين … لم تصل الآن» and its retry (`[data-ckretry]`). The browser test now holds the route at
  503, asserts the callout and no placeholder, then retries.
- **View buttons.** `syncPresets` scrolls the pressed preset into its list (only the list scrolls); the landscape list snaps
  to whole rows and is three rows high on a short screen.
- **3D highlight (`cockpit3d.js`).** An element with no slot parts whose art is `gauge` (the standby dials) gets a ring
  (`ringGeometry`: inner radius the pick box's half width + 7·s, 0.05 of its smaller half size thick and at least
  2.5 mm, 48 segments) in the face's plane, instead of
  the square frame of its pick box.
- Outside the flight page, the C172 viewer (`site/v2/viewer/main.js`, checked by `check:cessna3d`): the cut view clips the
  lamp materials and a copy of the dark material worn only by the skin's lights, antennas, seams and inlets; a lost
  WebGL context shows `.vlost` (a line in Arabic and «أعد تشغيل العرض», a reload) over the hidden canvas; the standard
  views (general, front, side, top) step back and pan so the whole aircraft sits between the stage's edges and the
  tool bar where it did not (phone portrait), and stay as they were where it did.

## Phase 5, lane 2 (world, cameras, sound)

### W3–W5: the world renderer as built (ق128–ق134)
Files: `site/v2/flight/world.js` (three.js), `site/v2/flight/world_geom.js` and `site/v2/flight/world_frame.js` (pure:
no three.js, no DOM, no JSON import, no randomness, no clock; tested in Node by `tests/sim/world_geom.test.mjs` (13) and
`tests/sim/world_frame.test.mjs` (4)). Not imported by `main.js` yet: the core step wires it after the merge.

#### `world_frame.js`
- `cameraPose(P, kin, camPos, camQuat) → { eye: [x, y, z], quat: [x, y, z, w] }`: the cockpit camera (position and
  three.js quaternion in the cockpit frame of `layout.js`, the cockpit group at the scene origin as `main.js` keeps it)
  as a camera of the world frame. `kin = fdm.kin()` (`{ pos_w, R_bn | q, cg_s }`).
- `cockpitToWorld(P, kin, c)`, `cockpitToStruct(P, c)`, `cockpitAxesToWorld(kin)` (3×3, columns = the cockpit's x, y, z
  in W), `quatToMat`, `matToQuat` (three.js's `[x, y, z, w]` order).
- Frames: cockpit +x right, +y up from the floor, +z aft from the panel face; `X = panel.x + c_z`, `Y = c_x`,
  `H = cabin.floor_h + c_y`; `s = [cg.datum_x − X, Y, −H]`; body `r = s − cg_s`; W = `nedToWorld(R_bn · r) + pos_w`.

#### `world.js`
```js
import { createWorld, renderLayered } from "./world.js";
import { cameraPose } from "./world_frame.js";
const world = createWorld({ P, world: WORLD, ground, std: WORLD.standards, quality: phone ? "low" : "high",
                            time: "day", vis_km: undefined /* P.v("world.vis_km") */, renderer });
// every frame, after the cockpit camera moved:
const pose = cameraPose(P, fdm.kin(), camera.position.toArray(), camera.quaternion.toArray());
world.update(pose.eye, dt, { quat: pose.quat, fov: camera.fov, aspect: camera.aspect, viewportH: canvas.clientHeight });
const info = renderLayered(renderer, world, scene, camera);   // { calls, triangles, world: { calls, triangles } }
```
- `createWorld` throws without `P` (with `P.v`), `world.airports`, or `ground.height`.
- `update(eye, dt, { quat, fov, aspect, viewportH, near })`: `eye` in the world frame (never a rebased scene point);
  `quat` `[x, y, z, w]` in the world frame; `fov` vertical degrees; `viewportH` CSS px (the PAPI dot sizes); `near` (m,
  default 1) for an outside camera closer to the airframe. Rebases the origin (512 m grid when the eye is 1024 m from it),
  picks the terrain, builds at most one chunk (plus any base chunk nothing covers: the first frame builds 12–14), merges
  per size, places the airports (visible within the terrain's reach + 3 km), colours the PAPI.
- `render(renderer)`: the world alone (autoClear). `renderLayered(renderer, world, scene, camera)`: the world, then
  `clearDepth()`, then `scene` with its `background` set to `null` for that render (put back after). The cockpit keeps its
  own lights; the world's sun and hemisphere light only the world. `setTime` does not touch the cockpit scene.
- `setTime("day" | "dusk" | "night", { papi })`: sky, fog colour, sun, ambient; PAPI step `day` / `night_high` (or the
  `papi` option: `night_low`). `setVisibility(km)`: fog density `√3.912 / V`, terrain reach `1.085 V`, camera far `1.25 V`.
- `origin` (getter, copy), `toScene(p, v3?)`, `place(obj, p)` (kept at world point `p` across rebases), `unplace(obj)`.
- `papi()` → `[{ site: "XSDR 27", id, colour, white, intensity, dark }]` of the last update (the in-range sites only);
  `papiSpread()` → `[{ site, k, sepPx, gapPx }]`; `sites` (`papiSites`); `height(x, z)` m MSL; `elevFt(x, z)`.
- `stats()` → `{ leaves, drawn, meshes, cached, pending, builds, forced, rebases, origin, triangles, buildMs, time,
  papiMode, vis_km, eye, airports: [{ ident, visible, rects: { white, yellow } }] }`. `dispose()` frees all it made.
- Draw calls (SwiftShader, `renderer.info`): world 8–15, total with the cockpit 34–37; triangles: world ≤ 77 k at
  1280×800 high, ≤ 24 k at 844×390 low (ق134).

#### `world_geom.js` (the pure arrays)
- Terrain: `terrainLeaves(eye, { far_m, agl_m, base_m = 32768, min_m = 1024, k = 1 })`, `ancestors`, `coverNodes(leaves,
  isBuilt)` → `{ draw, need, force }`, `chunkArrays(node, heightAt, colourAt, segs)` → `{ pos, nrm, col, fw, uv, idx }`
  (16 segments high, 8 low; skirts facing out), `mergeChunks(list, anchor)`, `rebase(origin, eye, 1024, 512)`.
- Colours: `groundContext(world)`, `groundBase(x, z, h_m, ny, cell_m, ctx) → [r, g, b, fw]`, `paveDist(x, z, inf)`, `hexLinear`,
  `srgbToLinear`, `noisePixels(size)` (the patchwork of equal squares, its hash and `grainPixels` went with phase 2 of the one
  cockpit: below).
- Airports: `pavementArrays(apt, anchor, lift_m)`, `markingArrays(apt, std, anchor, lift_m)` (one quad per
  `sim/markings.js` rectangle; XSDR 62 white + 74 yellow), `structureArrays(apt, anchor)`, `earClip(pts)`.
- PAPI: `papiHousingArrays(sites, anchor)` (a box on each `base_w`, front to `out`), `papiLens(site)` (on the front face,
  0.5 m up), `papiDots(eye_w, sites, std, mode)`, `dotPx(dist_m, viewportH, intensity)`, `papiFade(dist_m, range_m)`,
  `papiSpread(lensPts, eye_w, pxPerRad, viewportH)` → `{ k, sepPx, gapPx, pivot }` (screen-only spread from the inboard
  unit to 6 px at 800 px, never under 4; colours still from `pos_w`).
- Fog: `fogDensity(vis_m)`, `fogReach(vis_m, left = 0.01)`.

#### Not drawn
Curved taxiway fillets.

#### The look of the world (phase 2 of the one cockpit, lane R5)
Only the picture changed: `ground()`, the elevations, the markings, the PAPI and the runway data are as they were. New files, all of
them called by `world.js` only (`exterior.js` lost its ellipse shadow, `gnd_h` with it):
- `land.js` (pure): the made-up countryside as one function of the place, in JS and in GLSL (`LAND_GLSL`, the same hashes: tested):
  bent section lines with roads, tracks or hedges on them, sections cut into fields of different sizes and kinds, woods, villages at
  crossings, a river, a lake; `sectionThings(i, j, …)` = the trees and houses of a section. The flight model does not know them: the
  ground under the river is grass at the same height as before.
- `world_gl.js`: the shaders of the ground, the pavement and the paint, and the haze that the ground and the sky share. One 256 px
  noise texture (`noisePixels`), computed; reads inside branches choose its level themselves (`NZ`), the others leave it to the hardware
  (much cheaper in software drawing).
- `sky3d.js`: gradient with dither, haze band by the visibility, sun or moon at the place of `TIMES`, far hills, clouds, stars.
- `scatter3d.js`: trees and houses in at most three instanced meshes, their shadows (`high`), the villages' lights.
- `airfield3d.js`: the buildings' material and shadows, two wind socks that follow the wind of the flight model, tufts of grass (`high`).
- `acshadow.js`: the aircraft's shadow, one quad whose shader sends a ray toward the sun through the wing, tail, fin, fuselage, struts
  and wheels of the values file (`shadowShape`, `shadowPose` in `world_ext.js`): seen from the seat too.
- `world.update(…, { kin, wind: { dir_deg, kt }, t })`: `kin` for the shadow, `wind` and the clock `t` for the socks.
- `stats().pending` now counts terrain chunks and sections of trees still to build; `stats().scatter` = the things' own numbers.
- `quality: "low"`: a third of the trees, no shadows of things, no tufts, no crop rows, no fine grain, one read for the clouds.

### W8–W9: the aircraft from outside, the outside cameras and the sounds as built (ق135–ق137)
Files: `site/v2/flight/exterior.js` (three.js) with its pure numbers in `site/v2/flight/world_ext.js`;
`site/v2/flight/extcam.js` (pure); `site/v2/flight/audio.js` (`soundParams` and its helpers pure, `createAudio` WebAudio).
Tests: `tests/sim/world_ext.test.mjs` (12), `tests/sim/extcam.test.mjs` (8), `tests/sim/audio.test.mjs` (12). None is
imported by `main.js` yet: the core step wires them (below). New rows: `ext.*`, `cam.*`, `audio.*` in the block after the
last `annun.` row (all game values except `audio.ident_hz` and `audio.marker_codes`, read in the AIM on faa.gov).

#### `exterior.js` and `world_ext.js` (W8, ق135)
```js
import { createExterior } from "./exterior.js";
import { extInputs } from "./world_ext.js";
const ext = createExterior({ P, renderer, quality: phone ? "low" : "high" });   // buildC172() merged: 16 meshes
world.scene.add(ext.group);                     // world.scene's coordinates (world.origin taken off)
ext.setTime("day");                             // with world.setTime: reflections, glow size, disc brightness
// every frame, after world.update:
ext.update({ t: kin.t, dt, kin, origin: world.origin,
             inp: extInputs(sys.out, loop.servo, { nose_deg: fdm.detail().gear.nose_deg }),
             wheels: fdm.detail().gear.wheels });
```
- `kin = fdm.kin()`. The model sits where the flight model says: `modelToWorld(P, kin, noseX)` → `{ A, b }`,
  `poseElements(P, kin, noseX, origin)` (a Matrix4's elements, origin off). The CG of the model is `pos_w`.
- Surfaces by `surfaceAngles(P, c)`, the same rows and lines as `sim/aero.js` (elevator with the trim, tab, ailerons,
  rudder, flaps, nose steer); `extInputs` adds `loop.servo` (`elevator + ap_elev`, `aileron + ap_ail`) as `sim/loop.js`.
- Propeller: `propStep` (`PROP_SPIN`), disc above `ext.prop_disc_rpm` (back below 0.9 of it). Lamps from
  `sys.out.pwr.lights` (`lampStates`, `flashOn`: a flash between two frames is drawn). Wheels: `comp_m` per wheel id.
- `ext.setVisible(view.showExterior)`, `ext.stats()` → `{ meshes, drawCalls, triangles, lamps, discOn, srcMeshes,
  buildMs }`, `ext.lampWorld()`, `ext.modelToWorld(kin, m)`, `ext.noseX`, `ext.dispose()`.
- Measured (SwiftShader, not GPU numbers): the aircraft 15 draw calls (its shadow is the world's since phase 2), about 19,080
  triangles; with the world 28–29 calls and ~100 k triangles at 1280×800 and 844×390 (both pictures used the world's
  `quality: "high"`). Build 180–320 ms once (64 source meshes).

#### `extcam.js` (W8, ق136)
```js
import { createExtCam } from "./extcam.js";
import { cameraPose } from "./world_frame.js";
const cam = createExtCam(P, { world: WORLD, heightAt: ground.height,
                              reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches, mode: "cockpit" });
// every frame: the cockpit rig (camera.js) runs as today, then
const kin = fdm.kin();
const cp = cameraPose(P, kin, camera.position.toArray(), camera.quaternion.toArray());
const view = cam.update(dt, { kin, cockpitPose: { ...cp, fov: camera.fov }, viewport: { w: canvas.clientWidth, h: canvas.clientHeight } });
world.update(view.eye, dt, { quat: view.quat, fov: view.fov, aspect, viewportH: canvas.clientHeight, near: view.near ?? undefined });
// (renderLayered draws the cockpit `scene` with the rig's `camera`; when drawCockpit is true view.eye/quat are the rig's own)
ext.setVisible(view.showExterior);
ext.update({ /* as above */ });
if (view.drawCockpit) renderLayered(renderer, world, scene, camera);   // fully in the cockpit: world + cockpit layer
else world.render(renderer);                                           // chase, tower, or any move between modes
```
- `view = { mode, eye, quat, fov, near, drawCockpit, showExterior, tween, airport }`; `near` is 0.25 (chase), 1 (tower)
  or `null` (cockpit: world.js's own). `world.update` already sets `world.camera` from `eye`, `quat`, `fov`, `near`.
- Modes `MODES = ["cockpit", "chase", "tower"]`: `cam.setMode(name, { instant })`, `cam.cycle()` (the camera button);
  `TWEEN_S` 0.5 s eased (camera.js's own), a cut with `reducedMotion` (re-create or `setState` when the media query
  changes). Drags: in `chase` to `cam.look(dx, dy)`, in `cockpit` to the rig as today; `cam.resetLook()`.
- Chase: `cam.chase_m` [14 m behind, 3.5 m up], `cam.chase_tau_s` 0.6, `cam.chase_fov_deg` 50, `cam.min_agl_m` 1.5;
  level horizon; snap on a jump > 300 m or dt > 1 s. Tower: the nearest airport's tower at its `eye_h_m`
  (`data/world.json`), else `cam.roof_eye_m` above the tallest roof, else above the field; the span fills
  `cam.tower_frame` of the screen, fov held to `cam.tower_fov_deg` [1.2, 50]. `cam.towerEye(kin)`, `cam.state()`,
  `cam.setState(s)` (plain JSON), `cam.lookAngles()`.
- The cockpit eye, its presets and `rig.look` stay in `camera.js`: `extcam` only reads the rig's pose.

#### `audio.js` (W9, ق137)
```js
import { createAudio, soundParams, audioConsts } from "./audio.js";
const K = audioConsts(P);
const audio = createAudio({ P, volume: settings.volume, muted: settings.muted });   // the page keeps both (settings.js)
audio.attachUnlock(document);           // the context is made in the first pointerdown / keydown / touchend
let snd = null;
// every frame, with the SAME drained events the page shows as toasts (one loop.events() call per frame):
const evs = loop.events();
snd = soundParams(sys.out, { ...loop.env, horn: fdm.sens().horn }, evs, snd, K);
audio.update(snd);                      // false (nothing) before the first gesture
audio.setPaused(simPaused); audio.setVolume(v); audio.mute(m);   // from the page's controls
```
- `soundParams(out, env, events, prev, K)` → `{ t, engine: { gain, f0, harm, noiseGain, noiseLp }, starter, wind, rumble,
  flap, horn, apDisc, marker: { gain, f, code, key }, elt: { gain, sweep }, triggers: [{ voice: "chirp" | "ident", … }],
  state }` (plain JSON). `f0 = engineF0(rpm, K)` = rpm/30. Events read: fdm `touchdown` (`sink_fps`: one chirp a frame,
  full at `limit.sink_fps`), sys `sound` with `sound: "ident"` (`radio`, `morse`, `vol`) and `"ap_disconnect"` (`on`,
  `dur_s`). The marker from `out.av.audio.markerTone` ("O" | "M" | "I"), the ELT from `out.av.audio.elt`.
- The disconnect tone's `dur_s` counts down on `env.t` from the frame its event arrives (`state.apDiscLeft`, s); the
  event's own `t` is not read: it is the systems' clock, which starts again at 0 with each new systems object
  (`hook.airStart()`, `hook.trim()`), while `env.t` runs on. A frame whose `env.t` is behind the last one (a restore)
  counts as no time (review F1 of lane 2).
- Helpers: `morsePattern(morse, unit_s)`, `markerPattern(code, key)`, `markerKey(code, perMin, split)`, `MIX`, `VOICES`.
- The marker's `key` = [dot, dash, gap] s of that marker (`null` with no marker): `markerKey(code, audio.marker_rate[i],
  audio.marker_key_split)`. The code's shortest repeating group (OM "-", MM ".-", IM ".") with each sign's gap lasts
  60 / rate s: OM 2 dashes a second, MM 95 dot-dash pairs a minute, IM 6 dots a second (Instrument Flying Handbook,
  FAA-H-8083-15B p. 9-40, verified); only the 1 : 3 : 1 split inside the period is a game value (review F2 of lane 2).
  Measured in Chromium (OfflineAudioContext, `update()` every 0.05 s, 2 ms envelope): 120, 95.04 and 360.06 a minute.
- `createAudio({ P, volume, muted, ctx?, only? })` → `{ update, unlock, attachUnlock, setVolume, mute, setPaused, state,
  dispose, context, consts }`. The context suspends while `document.hidden` and resumes after (a context the page passes
  in `ctx` is left alone). No sound files: oscillators (a `PeriodicWave` engine) and noise from a seeded generator.
- Measured in Chromium (OfflineAudioContext, 48 kHz, last second of 2 s): the engine's spectral peak at 26.668, 49.998
  and 80.002 Hz for 800, 1500 and 2400 rpm.

#### Not done in W8–W9
Not wired into `main.js`; the lamps light no ground; the G1000 alert sounds (`alertTone`, chimes, altitude alert) are not
voiced; the outside aircraft is hidden while a move from or to the cockpit has the eye inside the airframe.

## Phase 5, core (free flight)

Decisions ق138–ق149 (C1), and the C2 additions «إضافة C2» under ق129, ق140, ق143 and ق144 (no free decision number was
left for C2). Files: `site/v2/flight/main.js` (the flight screen), `site/v2/flight/freeflight.js` (pure: imports only
`sim/vec.js`; no three.js, no DOM, no JSON import, no clock, no randomness; `tests/sim/freeflight.test.mjs`, 6 tests),
`site/v2/flight/perf.js` (C2, pure: the frame budget; `tests/sim/perf.test.mjs`, 7 tests), `site/v2/flight/world.js`
(C2: `BUILDS_PER_UPDATE`), `site/v2/flight/ui.js` (`sheetRoot`), `site/v2/flight/flight.css`, `sim/loop.js` (`alpha`,
`prevKin`), `tools/pages/build.mjs` (the page's description). Browser tests, in `check.sh` in this order after
`tests/flight_sim_hook_test.js`: `tests/flight_free_test.js`, `tests/flight_perf_test.js` (C2),
`tests/flight_circuit_test.js` (C2).

### Who may fly
- The start screen shows two cards: «القمرة» (free explore, unchanged) and «طيران حر». The free-flight card holds seven
  start buttons `[data-fly="<id>"]` for a subscriber and a lock (`.fl-flylock`, link `/account/?buy=1`) for anyone else.
- The check is `gate()` of decision ق1, unchanged: `!!(me && (me.admin || me.ent?.["1"]?.live))`. `enter({ fly })` refuses
  a flight without it; a `#fly-<id>` hash without it goes back to the start screen and clears the hash. No card for a later
  phase is shown (ق138).

### Starts (`freeflight.js`)
- `homeEnd(world)` → the runway end with the ILS (`"27"` in `data/world.json`).
- `freeStarts(world, P)` → `[{ id, teleport, sys, park, air, title, note }]` (title and note: arrays of Arabic text and
  `{ ltr }` parts): `ramp_cold` (ramp, cold), `ramp_run` (ramp, running, park SET), `hold` (`hold_27`, running),
  `lineup` (`rwy_27`, running, park OFF), `final` (`final_3nm_27`), `downwind` (`downwind_27`), `cruise` (`cruise_3000`).
  `startById`, `hashOf(id)` = `"#fly-" + id`, `idOfHash`.
- `applyStart({ hook, loop, makeSys, onSys }, start)`: `makeSys(start.sys, running ? { onGround: true, tas_ms: 0 } :
  undefined)` → `loop.setSys` → `onSys` → `hook.teleport(start.teleport)` → `loop.setChocks(false)` → the parking brake
  (`park`) → `loop.events()` drained → returns `hook.state()`. Used by the start and by «أعد». The cockpit screen keeps the
  chocks in.
- `stateParts({ crashed, paused, rotate, onGround, park })`, `fdmToast(ev, hard)` (touchdown with the sink rate in fpm,
  tail strike, runway excursion, bounds, over-g), `crashInfo(c)` → `{ title, cause, detail, known }` (Arabic, for every
  cause of `sim/gear.js` and `sim/fdm.js`: `CRASH_CAUSES`; `detail` = the sink rate in ft/min when the event has `sink_fps`
  (`terrain`, `structural`) or the load factor when it has `nz`, else none), `partsHTML(parts, esc)`, `partsText(parts)`.
- `blendKin(prev, cur, alpha)`: positions, time and AGL lerped, the attitude quaternion nlerped on the short arc, `R_bn`
  rebuilt from it; `prev` null or `alpha ≥ 1` → `cur`.

### `sim/loop.js` additions
- `loop.alpha`: the leftover accumulator over `STEP`, clamped to [0, 1]. `loop.prevKin`: `fdm.kin()` taken before the
  last step of the last `advance()` that stepped; `null` after `step()` alone, `setState`, `restore` or `pause`. The page
  draws `blendKin(loop.prevKin, fdm.kin(), loop.alpha)`. Nothing else in the loop changed (`tests/sim/loop.test.mjs`).

### The flight screen (`main.js`)
- `openCockpit({ fly })` builds the cockpit screen plus: the bar `.fl-fbar` («خروج», `[data-pause]`, `[data-cam]`,
  `[data-snd]`, `[data-set]`, 44 px, Arabic `aria-label`), the state chip `.fl-chip` (HTML, written on change), the crash
  dialog `.fl-crash` (`[data-again]` «أعد», `[data-crash-leave]` «خروج»), the rotate message `.fl-rotate`
  (`[data-rot-leave]`). The panel's version select moves into the settings sheet.
- Parts: `createWorld` (quality from the settings), `createControls` (its sets go straight to `sys.set`), `createExtCam`,
  `createExterior` (made the first time a camera leaves the seat), `createAudio` (unlocked in the start button's gesture),
  `createSettings` (`birjis-flight-settings`, ق125). `ui.js` gets `sheetRoot` = `.fl-dock`, so its sheets dock over the
  mode panel in flight.
- The frame (ق144): `controls.tick` → `loop.advance` → one `loop.events()` (system events to the toasts, flight-model
  events to the toasts and to `__sim.events()`, the crash check) → `modes.tick` → `rig.update` and the world camera
  (`cameraPose` of the blended kin, `extcam.update`, `world.update`, `exterior.update` when shown) → `displays.tick` (PFD
  ≤ 15 Hz, MFD ≤ 10 Hz, never both in one frame) and `cockpit.update`, hit buttons relaid at most every 100 ms and only
  while the cockpit is drawn → `soundParams` / `audio.update` (paused with the loop) → render (`renderLayered` in the
  seat, the world alone outside; skipped while paused with nothing changed) → `ui.update` when steps ran, the chip.
- Pause: the button and P (`controls.js` `onPause`); the page hidden pauses; resuming is refused while crashed or upright. Paused,
  `S.ctl.tick` gets dt 0 (review F2): the auto-rudder does not wind up on the frozen slip and a held key does not run the
  throttle or the trim (`flight_free_test.js`: 2.9 s paused, banked, PageDown held 1.2 s, the auto value, pedals and throttle
  unchanged).
- Modes in flight (review F1): the five modes stay and work. `view()` never takes `simView` while `S.fly` (the displays show
  the aircraft flying in every mode); `modes.setLive(() => ({ turn_dps: loop.ad.turn_dps, vsi_fpm: loop.ad.adc.vs_fpm,
  vs_fpm: loop.env.vs_fpm, lag: airdata.vs_tau_s > 0 }))`, so «محاكاة» has no slider and reads the aircraft, «أعطال» toggles
  ALT STATIC AIR, the vacuum (2017-2022) and DISPLAY BACKUP on the live systems. `flight_free_test.js` checks each mode in the
  air, banked: the PFD's IAS, roll and pitch equal `__sim.state()`.
- Cameras: C and the button cycle `cockpit` (the eye and every preset) → `chase` → `tower`; outside the seat the hit layer
  is hidden, a preset button returns to the seat, a drag turns the chase camera.
- Crash: `fdm.crashed` → loop paused, controls off, sheets closed, the dialog with `crashInfo(cause)`, focus on «أعد». The dialog is
  modal (review F3): `syncInert()` makes every other child of `.fl-app` inert while the rotate message (on top) or the crash
  screen shows, and nothing once both are gone («أعد», the phone turned).
  «أعد» = `applyStart` of the same start on the same page; «خروج» = the start screen (focus back on that start button).
- Phone upright (ق149): `(orientation: portrait) and (max-width: 600px)` → the rotate message, the rest `inert`, controls
  off, loop and sound paused, nothing drawn; turned back, the loop resumes only if the message paused it.
- Settings sheet: `settingsForm` in `.fl-dock` (`role="dialog"`) plus the panel version; Escape closes it; the sound
  button toggles the settings' `muted`; a quality change rebuilds the world (`low` chosen in the settings = pixel ratio 1; `auto` keeps the screen's up to 1.5 with the adaptive ratio, ق246; `auto` = low on a
  coarse pointer).
- Routing: `#cockpit` (the cockpit screen), `#fly-<id>` (a start; waits for the gate). Leaving disposes the controls,
  settings form, audio, hits, ui, modes, rig, cockpit, displays, exterior and world; `lastLeave` compares the renderer's
  memory before and after (geometries and programs equal; one texture may stay: three.js's shared 16x16 DFG table of the
  PBR materials, uploaded when the outside model is drawn and freed with the context).

### Test hook additions
- `__flight.screen` = `"flight"` in free flight; `__flight.fly(id)` (false for a visitor); `__flight.starts` (id,
  teleport, sys, air, title text).
- `__flight.flight` (null outside free flight): `{ start, world, controls, settings, extcam, exterior, audio, sound,
  view, draw, quality, crash, rotate, openSettings(), closeSettings(), cycleCamera(), again() }`.
- `__flight.state().fly`: `{ start, paused, cam, audio, settingsOpen, hitsHidden, ext, crash, rotate, quality, chip,
  world: { drawn, meshes, pending, triangles, rebases, origin }, draw }` (null on the cockpit screen).
- `__sim.events()` in free flight returns the flight-model events the page drained (kept up to 512) followed by any newer.

### The frame budget (C2, W10; plan §4; ق129, ق143, ق144 «إضافة C2»)
- `site/v2/flight/perf.js` (pure; the page passes the times): `STAGES` = `input, sim, news, modes, camera, displays, hits,
  sound, render, html` (the frame order of ق144); `createStageClock(now)` → `{ start(), lap(stage) → ms, at, stages,
  total() }`; `createFrameStats({ size = PERF_FRAMES })` → `add({ stages, steps, interval, calls, triangles, dpr, rendered })`,
  `summary()` → `{ n, p50, p95, max (per stage and "frame" = the frame's whole JS), simDisplays (sim + displays as run),
  sim2Displays (sim scaled to `STEPS_60` = 2 steps + displays: a 60 fps frame), calls, triangles, steps, interval, dpr }`,
  `reset()`; `quantile(values, q)`; `hudLines(summary, extra)`; `createDprGovernor({ cap, floor, overMs, overS, upMs, upS,
  maxUpS })` → `update(intervalMs, dtS)` → the pixel ratio, `dpr`, `state()`, `reset(cap?)`.
- Constants: `PERF_FRAMES` 240 (method), `DPR_CAP` 1.5 and `DPR_FLOOR` 1, `DPR_OVER_MS` 22 for `DPR_OVER_S` 2 s (plan §4);
  `DPR_UP_MS` 18 for `DPR_UP_S` 4 s, doubled after each drop that comes within `upS + overS` of a rise, up to
  `DPR_UP_MAX_S` 64 s, the frame time being the median interval over `DPR_WIN_S` 0.5 s (method: hysteresis, and a hitch is
  not a slow device). With cap ≤ floor (quality «low») the governor changes nothing.
- `main.js`: every stage of `flyFrame` is lapped; the governor is fed only drawn frames that follow a drawn frame
  (`drewLast`, reset when the page is hidden) and sets `renderer.setPixelRatio` (`setDpr`) when its answer changes.
  `setQuality` resets it to `dprOf(q)` (low = 1, high = min(devicePixelRatio, 1.5)) and makes the new world's first update
  at once (`flyView(0)`), outside the frame loop.
- `?perf=1`: a HUD `.fl-perf` (`dir="ltr"`, `lang="en"`, `aria-hidden`, Latin, fixed width) over the stage, written at most
  every `PERF_HUD_MS` 500 ms: p50/p95 ms of sim, displays, render and the frame's JS, sim + displays (as run and for two
  steps), the frame interval and fps, steps, draw calls, triangles, the pixel ratio and its cap, the camera; each stage is
  also a User Timing measure `fl:<stage>` (cleared with each HUD write). Without `?perf=1`: no HUD and no measures (the
  stage clock still runs, a few `performance.now()` calls a frame, for the governor and `__flight.perf()`).
- Outside the seat (chase, tower) `displays.tick` and `cockpit.update` are not called: nothing shows them. Back in the seat
  the displays repaint from their signatures as before.
- `world.js` `BUILDS_PER_UPDATE` = 1: the first update after `createWorld` builds the whole base cover (12–14 chunks; the
  page makes it when the screen opens or the quality changes, outside the frame loop); after it at most ONE chunk is
  built per update, a base chunk that nothing covers first (left out of the merged mesh until built: a hole far out in the
  haze for a frame or two). `stats()` adds `frameBuilds`, `maxFrameBuilds` (the most in one update after the first),
  `frameMerges`, `mergeMs`, `updateMs`; `pending` counts needed and forced chunks.
- `__flight.perf(reset = false)` (null outside free flight): `{ on, ...summary, dprNow, cap, gov, quality, cam, world: {
  frameBuilds, maxFrameBuilds, frameMerges, mergeMs, buildMs, updateMs, builds, pending, triangles }, paint:
  displays.stats(), hud }`; `reset` starts the statistics and the displays' paint times again.
- `tests/flight_perf_test.js` (flock; CDP `Emulation.setCPUThrottlingRate` 4): a 844x390 touch phone (DPR 3, `?perf=1`,
  quality low) and a 1280x800 desktop (DPR 2, quality high), starts `lineup` and `cruise`, the loop running. Cockpit eye
  view, 8 s: draw calls ≤ 150 and triangles ≤ 300 k (asserted); then 8 s with the 2D canvas raster calls (`fill`, `stroke`,
  `fillRect`, `strokeRect`, `clearRect`, `fillText`, `strokeText`, `drawImage`, `putImageData`) made no-ops on both 2D
  context prototypes, because here the 2D canvas is software and its raster lands on the page's CPU: the p95 of
  `sim2Displays` is REPORTED against the plan's 6 ms and ASSERTED only under a regression ceiling `CEILING_MS` = 25 ms.
  Chase and tower, 5 s each: zero display paints, calls and triangles reported. In every window `maxFrameBuilds` ≤ 1. The
  desktop governor goes 1.5 → 1; the phone HUD and measures exist, the desktop (no `?perf=1`) has neither. No console
  error, no other host. `FLIGHT_PERF_JSON=<file>` writes the numbers; pictures `perf-<phone|desktop>-<cam>.png`.

### The circuit test (C2, W11; ق140 «إضافة C2»)
- `tests/flight_circuit_test.js`: the page's own loop flies a whole left circuit on runway 27 from the `lineup` start. The
  pilot is a script the test injects (nothing of it is in the product): `tests/sim/lib/pilot.mjs` bundled by esbuild as an
  IIFE (`window.__pilotLib`) plus the circuit of `tests/sim/lib/cold_flight.mjs` ported with the same method constants. It
  reads only `window.__sim.state()` (an adapter builds the pilot's `sens()`/`env()`; the side force from `slip` and
  `ball_k`) and moves the controls only through `window.__sim.input()`; the loop is paused and stepped with
  `__sim.step(CTL_EVERY)` (4 steps, 30 Hz control). Phases: takeoff → crosswind → downwind → base → final → rollout →
  stopped. On the final a frame is drawn every 15 control ticks and `world.papi()` read for site "XSDR 27".
- Asserted: a `liftoff` event; on the downwind (level-off to abeam the threshold) the MSL altitude within ±100 ft of
  `tpa_ft`; the PAPI on the final (review F7 of the free-flight core: «at least once» passed a dive through the path): of the
  readings between `PAPI_BAND_FT` 100–500 ft AGL, at least 10 and at least `PAPI_ON_PATH` 60 % two white two red, and no
  four red below `PAPI_LOW_FT` 300 ft (method numbers of the test); one `touchdown`, no alarm event (stall, excursion,
  hard landing, tail strike); the touchdown inside the painted touchdown zone of runway 27 (from the threshold to the end
  of its last TDZ bar group, `sim/markings.js` `runwayLayout`: 1595 ft) and on the centreline: both main wheels inside the
  unpainted lane between the TDZ bars (|`cl_dev_m`| + half the main-wheel track 1.285 m ≤ `inner_ft`/2 = 5.49 m, so
  |off| ≤ 4.2 m; the lane a pilot aims the wheels at); no crash; stopped under 0.5 kt on the runway; no console error, no
  other host. Pictures `circuit-1-lineup` … `circuit-7-stopped` (the final's taken at the first 2W2R below 400 ft AGL with
  the heading within 5° of 270). `FLIGHT_CIRCUIT_JSON=<file>` writes the phases and samples.
- Result (deterministic, the same numbers in two runs, ≈ 2 min): liftoff 63.8 KIAS at 25.0 s; downwind 1540.9–1620.7 ft
  (worst 59.1 ft from 1600), abeam 1619.1 ft, 84.9 KIAS, 992 m out; PAPI 2W2R in 121 of the 131 readings between 100 and 500 ft AGL
  (92.4 %; the other 10 1W2R), no four red below 300 ft, in all 143 of 175 readings, the first 514 ft AGL 2595 m before the
  threshold; touchdown 332 m (1090 ft) past the threshold, −0.61 m off the centreline, 1.76 ft/s,
  49.8 KIAS, pitch 2.7° (the Node cold flight: 331.9 m, −0.614 m, 1.84 ft/s); stopped at 338.7 s, 654 m past the threshold,
  0.07 m off the centreline. Events: `liftoff`, `touchdown` only. Wind calm.

### Measured (Chromium, SwiftShader: not GPU numbers)
- 1280x800, quality high: ≈ 6–7 frames a second; the sim runs at ≈ 0.43–0.5 of real time (review F4: the cap that bites is
  `MAX_STEPS` = 8 steps a frame, 66.7 ms of flight, so below 15 frames a second the flight runs slow; `MAX_FRAME` 0.25 s bites
  only below 4. Kept at 8 on purpose: more steps a frame make a slow device's frames heavier still; no hint to the player
  yet; Phase 6 ق161 adds the badge «الطيران أبطأ من الحقيقي»). World
  72 k triangles; 33 draw calls in the seat (12 the world's), 29 outside; the exterior 17 meshes, 16 draw calls, built
  in 170–190 ms. 844x390, quality low: ≈ 18–20 frames a second at real time, world ≈ 22 k triangles. The flight bundle
  grew from 1.45 MB to 1.54 MB.
- With the touch overlay shown, lined up on 27 in the eye view (review F6: «covered» = the hit button's centre is under the
  overlay, «answering» = the rest): 1280x800 covered 2, answering 33 of 35 (the MFD's lower right keys under the yoke pad's
  «ثبّت», the flaps knob under the pad); 915x412 covered 5, answering 10 of 15; 844x390 covered 6, answering 8 of 14 (the
  MFD bezel cluster and the GI 275 group under «ثبّت», the MFD softkeys and the hand mic under the yoke pad, the yoke's two
  buttons under the yoke pad and the rudder strip; 915x412 the same without the bezel cluster). «أدوات» hides the overlay
  and then all of them answer (ق126); a layout that needs no hiding is not done. (Phase 6 ق163: 0 covered with the right
  hand at all three sizes; see «Phase 6, lane B part 1».)

- C2, CPU ×4 (`tests/flight_perf_test.js`), cockpit eye: draw calls 32–35, triangles 30–33 k (phone, low)
  and 75–83 k (desktop, high); the world ≈ 22 k (phone). Chase and tower: 24–29 calls, 37–43 k (phone) and 83–100 k
  (desktop) triangles, 0 display paints, frame JS p50 10–19 ms. One chunk at most per frame everywhere.
- The JS budget (plan: sim + displays < 6 ms at p95) is MISSED, about 2×: with the raster stubbed, `sim2Displays` p95 =
  13.4 / 13.6 ms (phone lineup / cruise), 11.5 / 13.4 ms (desktop); with the software canvas raster 14.0–19.3 ms. The sim
  is ≈ 5.6–5.9 ms for two steps at p95 (≈ 1–1.5 ms a step at p50; spread over avionics, systems, radios, aero, gear and
  allocation, no single hot spot), the displays 6.8–9.4 ms at p95 (the MFD painter ≈ 3–4 ms of JS, mostly `fillText` of
  the map labels and top bar, then the terrain raster). The frame as run takes 8 steps (the `MAX_STEPS` cap, review F4), so the sim stage
  is 8.6–16 ms p50 there. Render (software WebGL) 31–48 ms p50 in the seat, 3 ms outside; frame interval 100–117 ms on the
  phone, 200–250 ms on the desktop.

### Not done in the core step
No missions, checklists in flight, logbook or role play (later phases); no frame-time numbers on a real phone or GPU;
the overlay still covers a few cockpit buttons until «أدوات» hides it; the chase camera's drag has no keyboard twin.
C2: the 6 ms JS budget is not met (above; asserted only under the 25 ms ceiling). Ideas, not done: the avionics and
radios at a lower rate than the flight model, fewer allocations a step (`pick` twice a step, deep copies in `writeOut`),
the MFD map labels and terrain raster cached across paints or split over frames, chunk building in a Worker. The `?perf=1`
HUD covers the phone's flaps chip (a debug view only).

## Phase 6 / lane A: the checklist runner, the grading and their rows (M0–M2, decisions ق150–ق154)

Files: `data/c172s-training-values.json` (the `acs.*`, `score.*` and `game.*` rows, one block after `limit.excursion_kt`),
`data/checklists.json` (new top-level keys `phases` and `list_acs`), `sim/checklist.js`, `sim/score.js`. Both modules are
pure (no three.js, no DOM, no JSON import, no clock, no randomness; the structure, the values and the controls are passed
in) and serialize to plain data. Tests: `tests/sim/params.test.mjs` (the rows), `tests/sim/checklist.test.mjs` (10 tests),
`tests/sim/score.test.mjs` (14 tests, two of them fly the cold-and-dark circuit of `tests/sim/lib/cold_flight.mjs`).

### The rows (M0, ق150)
- `acs.*` (43 rows): tolerances and procedural items read in FAA-S-ACS-6C (November 2023), each with the printed page and
  the task element in `source` (for example «الصفحة 17، العنصر PA.III.B.S5») and `verified: true`. A band is relative to the
  mission's target: `acs.takeoff_vy_kt` `[-5, 10]` = Vy −5/+10; `acs.pattern_alt_ft` `[-100, 100]`; `acs.touchdown_ft`
  `[0, 400]` = on or past the aim point by at most 400 ft (`acs.short_touchdown_ft` `[0, 200]`). Single numbers are limits
  (`acs.nav_route_nm` 3, `acs.stall_bank_max_deg` 20, `acs.slow_stall_min_agl_ft` 1500, `acs.power_on_stall_min_pct` 65,
  `acs.steep_turn_bank_deg` 45). Procedural items have `value: true` (`acs.start_checklist`, `acs.taxi_brake_check`,
  `acs.taxi_hold_line`, `acs.landing_control`, `acs.unsat_safety`, `acs.unsat_tolerance`, ...).
- `score.*` (26 rows, game values): `score.grace_s` 3, `score.capture_s` 20, `score.approach_floor_agl_ft` 50,
  `score.taxi_moving_kt` 1, `score.brake_check_s` 10, `score.brake_min` 0.2, `score.sink_smooth_frac` 0.35,
  `score.chk_dwell_s` 1, `score.chk_order_dwell_s` 8, the weights `score.w_*` (points: band 10, touchdown 10, hard landing
  20, tail strike 25, excursion 25, overspeed 20, flap overspeed 10, over-g 25, engine limit 10, stall 15, crash 100,
  checklist item 2, item out of order 1, a list's cap 10, brake check 5, hold-short 10) and `score.grade_min`
  `[100, 85, 70]` (S, A, B; C below).
- `game.pattern.downwind_kias` 80 (ق154): the downwind speed the pattern mission asks for (the IM gives no pattern speeds,
  `pattern.speeds` is null, ق19).
- `tests/sim/params.test.mjs`: `score.` and `game.` are game prefixes (source «قيمة لعبة», no URL, not verified); every
  `acs.*` row is verified, names FAA-S-ACS-6C, a page and a task element, and the block is contiguous.

### `data/checklists.json` additions (M1)
- `phases`: mission phase → the lists it opens: `preflight` → `preflight_cabin`, `before_start`, `start`, `after_start`,
  `taxi`, `runup`, `takeoff`, `climb`, `cruise`, `descent` (each its own list), `downwind` / `base` / `approach` →
  `before_landing`, `after_landing`, `securing`. Emergency lists are in no phase: they are opened by name.
- `list_acs`: list → the `acs.*` row its grade uses (`start`, `before_start`, `after_start` → `acs.start_checklist`;
  `runup` → `acs.before_takeoff_checklist`; `before_landing`, `after_landing` → `acs.landing_checklist`; `em_*` →
  `acs.emergency_checklist`; ...). `runnerIssues(structure, P)` checks both (every normal list in a phase, every list with
  a row of the values file).

### `sim/checklist.js` (M1, ق151, ق152)
```js
import { createChecklist, runnerIssues } from "../sim/checklist.js";
const ck = createChecklist({ structure /* data/checklists.json */, P, controls /* data/cockpit-controls.json */, variant });
ck.phase("taxi") | ck.phase(["after_start", "taxi"])   // opens the phase's lists, closes the other phase lists
ck.open("em_low_volts"); ck.close("em_low_volts")      // by name (stays open across phases)
ck.update({ sw: sys.sw, out: sys.out }, dt)            // the runner's clock moves by dt; returns events
ck.tick(itemId, "hand" | "mfd"); ck.skip(itemId)
ck.state(listId) → { id, open, done, cursor, current, items: [{ id, auto, done, by, t, ooo, skipped, now }] }
ck.openLists(), ck.closed(), ck.lists(), ck.listOfItem(id), ck.phases(), ck.t, ck.serialize(), ck.restore(o)
```
- The judge is `evalExpect` of `sim/checklists.js` (imported, not copied). An item with `expect` is auto, one without is
  manual. `cursor` = the first auto item not done; `current` = the first item not done (what the panel highlights).
- Auto tick: the cursor's expect has held `score.chk_dwell_s`; items behind it that already hold follow in the same update.
  A cursor seen true at an update (even for less than the dwell) ticks once the next auto item holds for the dwell (the
  start list's mixture at cut-off while cranking: 0.33 s in the cold flight).
- Out of order: an auto item after the cursor that was false since the list opened (or since an earlier item with the same
  expect ticked) and then held `score.chk_order_dwell_s` ticks with `ooo: true` and an `out_of_order` event naming the item
  the list expected. A state true since the open never counts as the player's.
- `tick(id)`: a manual item always; an auto item unless its expect was false at the last update (`tick_refused`
  `not_yet`); a closed list refuses (`closed`).
- Events: `list_open`, `item_done { item, by: "auto" | "hand" | "mfd", ooo }`, `out_of_order { item, expected }`,
  `item_skipped`, `tick_refused { item, why }`, `list_done`, `list_closed { missed, unchecked, unknown, unconfirmed,
  skipped, out_of_order }`. At the close an auto item not done is `missed` when its expect is false then (or it was
  skipped), `unchecked` when it is true then (the list never got there), `unknown` when it cannot be told; `unconfirmed`
  = manual items not ticked. Each event has `list` and `t` (the runner's clock).
- The MFD CHECKLIST page keeps the real unit's manual check (ق152). The page may pass an ENT check of a manual item as
  `tick(id, "mfd")`; nothing the runner does changes the MFD's own list state.

### `sim/score.js` (M2, ق150, ق153, ق154)
```js
import { createScorer, sampleOf, gradeOf, scoreIssues, CRITERIA } from "../sim/score.js";
const sc = createScorer({ P, criteria: ["takeoff_vy", "pattern_alt", ..., "chk.*"], ctx: { tpa_ft, aim_ft, ... }, listAcs: structure.list_acs });
sc.phase("downwind") | sc.phase(["taxi"])             // which criteria are judged
sc.sample(sampleOf(loop.env, sys, P))                 // every few steps; s.t is the flight's clock
sc.event(e)                                           // loop.events() of the fdm (touchdown, overspeed, ...) and the runner's list_closed
sc.measure("hold_short", past_ft)                     // the mission's own measures (hold_short, steep_rollout, nav_route, nav_eta)
sc.target("hdg_deg", 270)                             // a ctx target from here on
sc.live() → [{ id, out_s, dev, value, limit, failed, grace_s }]   // stretches outside now: the coach warns before a deduction
sc.result({ aids }) → { points, grade, aids, criteria: [{ id, acs_id, measured, limit, pass, deducted, rule_id, verified, coach, out_s, n, items? }] }
sc.criteria(), sc.t, sc.serialize(), sc.restore(o)
```
- `sampleOf(env, sys, P)` → `{ t, kias (env.ias_kt, else P.kiasFromKcas), msl_ft, agl_ft, alt_ft, vs_fpm, gs_kt, hdg, trk,
  roll, pitch, onGround, x, z, flaps, rpm, cht, oilT, oilP, running, power_pct, brake (the larger toe brake), park }`.
- Criteria (`CRITERIA`, phases by default; a mission may pass `{ id, phases }` to change them):
  band `takeoff_vy` (climb), `short_climb_vx` (climb_vx), `goaround_vy` (go_around), `pattern_alt` and `pattern_spd`
  (downwind: level, until abeam), `approach_spd` (final, above `score.approach_floor_agl_ft`), `short_approach_spd`
  (final_short), `best_glide` (glide), `nav_alt`, `nav_hdg` (cruise), `steep_alt`, `steep_spd`, `steep_bank`
  (steep_turn), `slow_alt`, `slow_hdg`, `slow_spd`, `slow_bank` (slow_flight), `stall_hdg`, `stall_bank` (stall_entry);
  max/min `stall_bank_max`, `slow_stall_agl`, `power_on_stall`, `eng_rpm`, `eng_cht`, `eng_oil_t`, `eng_oil_p_hi`,
  `eng_oil_p_lo` (after `engine.oil_press_rise_s[1]` of running); events `overspeed`, `flap_overspeed`, `over_g`,
  `stall`, `crash`, `tail_strike` (every phase), `excursion` (takeoff, final, landing), `taxi_excursion` (taxi, taxi_in);
  `touchdown_sink`, `touchdown_zone`, `short_touchdown_zone`; `brake_check` (taxi); measures `hold_short`,
  `steep_rollout`, `nav_route`, `nav_eta`; `chk.<list>` or `chk.*`.
- Targets: Vy and Vx by altitude between the sea-level and 10,000 ft rows; the approach band between
  `spd.approach_flaps_up` and `spd.approach_flaps_full` by the flaps' angle; `ctx.tpa_ft`, `ctx.aim_ft`,
  `ctx.pattern_kias` (else `game.pattern.downwind_kias`), `ctx.cruise_ft`, `ctx.hdg_deg`, `ctx.entry_ft`,
  `ctx.entry_kias`, `ctx.entry_hdg`, `ctx.slow_kias`, `ctx.bank_deg`. A criterion without its target is `not_judged`.
- Judging: from the phase's start once captured (first sample inside, or `score.capture_s` later); air criteria skip the
  ground. A stretch outside longer than `score.grace_s` fails the criterion (its weight once); a shorter one is
  `brief_out` (a coach note). `measured` = the worst value (of the failing stretches when it failed), `limit` = the band
  then. Rule ids: `ok`, `not_judged`, `out_of_band`, `brief_out`, `over_limit`, `limit_event`, `crash`, `hard_landing`,
  `firm_landing`, `td_short`, `td_long`, `td_off_runway`, `brake_late`, `past_hold_line`, `chk_missed`, `chk_order`,
  `chk_unconfirmed`, `leg_missed` (ق216).
- Only a verified `acs.*` row deducts. With an unverified row the criterion still fails (`pass: false`) but `deducted: 0`,
  `coach: true`, `verified: false`.
- Checklists: `chk.<list>` deducts `missed × score.w_chk_item + out_of_order × score.w_chk_order`, at most
  `score.w_chk_cap`; unchecked and manual items only coach.
- Grade: `points = max(0, 100 − Σ deducted)`; `gradeOf(points, aids, P)`: S = `score.grade_min[0]` (100) and no aid, A ≥
  `[1]`, B ≥ `[2]`, C below. `result()` does not change the state.

### Measured (Node, `tests/sim/score.test.mjs`, the scripted cold-and-dark circuit, seed 1)
- Clean: 100 points, grade S. `takeoff_vy` worst 76.4 KIAS (band 68.9–83.9), `pattern_alt` worst 1500.1 ft (the capture,
  band 1500–1700), `pattern_spd` 73.1 KIAS (70–90), `approach_spd` 68.4 (55.8–80.8), touchdown 68.8 ft past the aim point
  (1020 ft, `markings.aiming_start_ft`), sink 1.8 ft/s, brake check 2.4 s after first moving; every list closed with no
  auto item missed (the test turns the landing light and the strobes off after landing; the script leaves them on).
- The world copy with the pattern altitude 200 ft higher (the mission still asks for 1600 ft): `pattern_alt` fails at
  1800.9 ft (band 1500–1700, 35 s outside), −10 → 90 points, grade A; the same recorded stream with
  `acs.pattern_alt_ft` unverified: `deducted: 0`, `coach: true`, 100 points.
- The two flights take ≈ 40 s of the test's wall time (the file runs in its own process under `tests/sim/index.mjs`).

### Not done in lane A part 1
The missions themselves, the HTML checklist panel and the MFD's ENT forwarding (part 2 and the page). The gust factor
PA.IV.B.S7 adds to the approach speed is not added to the target. The centreline alignment at touchdown and the
ground-reference maneuver bands (600–1000 ft AGL, PA.V.B) have no criterion yet. The hold-short, roll-out heading and
checkpoint measures need the mission to measure them.

## Phase 6 / lane A part 2: the missions, the coach and their texts (M3–M4, decisions ق155–ق159)

Files: `data/missions.json` (new), `sim/mission.js` (new), `sim/assist.js` (new), `sim/hook.js` (`hook.mission`),
`sim/score.js` (min measures, `edges()`, four criteria), `data/c172s-training-values.json` (`game.mission.*`,
`game.coach.*`, `score.w_preflight`, `score.w_runup`: one block after `game.pattern.downwind_kias`, all «قيمة لعبة»,
`verified: false`), `content/c172/cockpit-modes.json` (`flight_game`, paid), `content/schemas/cockpit-modes.schema.json`,
`tools/pages/paid.mjs` (one line). Both modules are pure (no three.js, no DOM, no JSON import, no clock, no randomness but
the seeded `sim/rng.js`; data and values passed in) and serialize to plain data. Tests: `tests/sim/mission.test.mjs`
(14), `tests/sim/assist.test.mjs` (11), `tests/sim/hook.test.mjs` (imports), `tests/security_test.mjs` (probes; the tripwire self-test now counts 21 paid English keys).

### `data/missions.json` (public: ids, structure, titles; no number, only `v:` references to the values file)
- `walkaround`: `points` (cabin, tail, wing_r, nose, wing_l: the IM's order, pp. 4-7 to 4-11), `covers` (`pitot_cover`
  blocks the pitot, the three tie-downs and the chocks hold the aircraft), `defects` (`fuel_water` arms an engine failure
  in the climb, `oil_low`, `pitot_blocked`), `install` (chocks and pitot cover, put back at the securing).
- `phases`: the catalogue, phase → `ck` (the checklist phases it opens) and `sc` (the scorer phases it judges).
- `criteria_sets`: `@limits` (overspeed, flap overspeed, over-g, stall, crash, the engine limits).
- `missions[]`: `{ id, n, title_ar, title_en, graded?, start: { sys: "cold"|"running"|"air", teleport, park, covers,
  defect }, dep: { apt, rwy }, arr?, route?, cruise_ft?, weather?: { wind: { rwy, rel_deg, kt } }, phases: [id |
  { id, ck, sc }], failures?: [{ fail, at: { phase, agl_ft | after_s }, opens, then }], criteria: [ids | "@set" |
  "chk.<list>" | "chk.*"], aids: { levels: ["all","some","none"], take_me }, unlock: null | { after, min_grade } }`.
- The ladder: `m0_walkaround`, `m1_start`, `m2_taxi_runup`, `m3_takeoff`, `m4_pattern`, `m5a_xwind`…`m5d_xwind`
  (`game.mission.xwind_kt` 0/5/10/15 from the right of runway 27), `m6_efato`, `m7_electrical`, `m8_trip` (XSDR 09 →
  XKAMR → XNKL 05 at `game.mission.cruise_ft`), `m9_full` (cold and dark to secure, 19 phases), `free` (`graded: false`).
- `missionIssues(missions, { P, structure, world, criteria, failures })` → [] when every phase, criterion, list,
  failure, `v:` reference, teleport and unlock exists.

### `sim/mission.js`
```js
import { createMission, missionSnap, applyEffects, noseAhead, defectOf, unlocked, resolveRef, missionIssues } from "../sim/mission.js";
const m = createMission({ P, missions, structure /* data/checklists.json */, world, controls, variant, id, seed, attempt, aids: "all" | "some" | "none" });
m.setup()          // { sys, teleport, park, wind: { dir_deg, kt, gust_kt, turb } | null }: the driver does it before begin()
m.begin(snap)      // first phase; returns events (effects: the covers' chocks and pitot block)
m.update(snap)     // one frame: snap = missionSnap(loop, loop.events(), { nose_m? }) = { env, sys: { sw, out }, events }
applyEffects(loop, events)   // the driver's side: { do: "chocks", on } → loop.setChocks; { do: "fail", name, on } → sys.fail; { do: "wind" }
m.walk(point) / m.fix(item) / m.board() / m.install(item) / m.tick(item, by) / m.skip(item) / m.abort() / m.end()
m.current()        // { list, item, control, auto, now }: emergency lists first; the runner's cursor, else a manual item
m.takeMe()         // the same, counted as an aid; null with aids "none" or aids.take_me false
m.aid("hint" | "take_me")   // counted (an S needs none)
m.state()          // { id, phase, phases, t, over, reason, walk, aids, aid_level, live, lists, fired, logbook, result }
m.result()         // the scorer's { points, grade, aids, criteria } now (null for the free flight)
m.logbook()        // after mission_done: { mission, dep, arr, hobbs_h, air_h, air_s, landings, grade, points, aids, secured }
m.live(), m.edges(), m.phase, m.over ("done" | "failed" | null), m.defect, m.def, m.checklist, m.scorer, m.serialize(), m.restore(o)
```
- Events `{ src: "mission", kind, t, ... }`: `phase_change { from, to }` (the last one `to: "done"`),
  `criterion_warn { id, value, limit }`, `criterion_fail { id, rule_id, measured, limit, deducted }`,
  `failure_fired { fail, opens }`, `walk_seen { point, items }`, `item_fixed`, `item_installed`, `boarded`,
  `refused { what, why }`, `effect`, `mission_done { result, logbook }`, `mission_failed { reason: "crash" | "aborted",
  result }`; and the runner's (`src: "checklist"`: `list_open`, `item_done`, `out_of_order`, `list_closed`, ...).
- Gates (ق156): every condition holds `game.mission.gate_dwell_s` (before_start, start, landing at once); a go-around
  from approach or landing goes back to the crosswind leg. Exit measures (ق157): `preflight_defect`, `preflight_covers`,
  `hold_short` (nose past the line, ft), `runup_check` (magnetos checked), `nav_route` (NM), `nav_eta` (minutes).
- `secured: true` only when the mission has a `secure` phase and reached done (the logbook stamp); the free flight's
  `end()` gives an entry with `result: null`; a graded mission refuses `end()` (`graded_mission`).
- New criteria in `sim/score.js`: `preflight_defect` (min 1), `preflight_covers` (max 0) on `acs.preflight_inspect`
  (`score.w_preflight`), `runup_check` (min 2) on `acs.before_takeoff_checklist` (`score.w_runup`), `hold_short` (max 0,
  `past_hold_line`). `edges()` → `[{ id, value, lo, hi, dev, frac, inside }]` for the active captured bands.

### `sim/assist.js` (the coach, ق159)
```js
import { createAssist, assistView, COACH_RULES, LEVELS, quantityOf, controlOf, assistIssues } from "../sim/assist.js";
const a = createAssist({ P, level: "all" | "some" | "none", structure });
a.update(assistView(P, mission, snap, fdmEvents.concat(missionEvents)))
  // → [] or [{ src: "assist", kind: "coach", rule, cls: "warn" | "hint", t, cause, criterion?, side?, list?, item?, target?, aid }]
a.takeMe(mission.current())   // the control id, or null; a.level, a.count, a.serialize(), a.restore(o)
```
- Rules (`COACH_RULES`, by priority): `emergency`, `stall_horn`, `vne_near`, `flap_speed`, `speed_hi|lo`, `alt_hi|lo`,
  `hdg_hi|lo`, `bank_hi|lo`, `eng_hi|lo`, `power_lo`, `agl_lo`, `item_forgotten`, `item_waiting` (the only hint). The
  line's `rule` is the key of its text. Rows: `game.coach.min_gap_s`, `edge_frac`, `item_wait_s`, `margin_kt`,
  `quiet_agl_ft`, `repeat_s`.

### `hook.mission` (ق158; tests and the page)
`createSimHook({ P, loop, world, makeSys, onSys, missions, checklists })`; without a started mission nothing changes.
`hook.mission.start(id, { seed, attempt, aids })` → `state()`; then `hook.step(n)` updates it every 4 steps (30 Hz) or the
page calls `hook.mission.drive(fdmEvents)` once per frame; the coach runs inside drive (its lines join the events; a hint
is counted). `events()` drains; `state()`, `result()`, `logbook()`, `current()`, `takeMe()`, `aid(k)`, `walk`, `fix`,
`board`, `install`, `tick`, `skip`, `abort`, `end`, `serialize()` (`{ id, seed, attempt, aids, n, state, assist }`),
`restore(o)`, `active`, `runner`, `coach`. `hook.events()` still returns every fdm event (those the mission drained
first, in order).

### The paid texts (`content/c172/cockpit-modes.json` → `flight_game`)
`{ note, missions: { <mission id>: { fg_brief_ar, fg_brief_en, fg_tip_ar, fg_tip_en } }, coach: { <rule>: { fg_line_ar,
fg_line_en } }, debrief?: { <score rule_id>: { fg_tip_ar, fg_tip_en } } }` (debrief planned, schema only). The `fg_` prefix
keeps the paid field names (`tests/lib/leak.cjs` PAID_AR and their `_en`) unlike any public identifier: a bare `tip_en` is
inside `wing.tip_end_y` of the generated model, which `tests/c172_gen_test.mjs` would take for a paid field. Served with the other mode texts by
`GET /api/cockpit/1` (`cockpitModesPayload` → `modes.flight_game`), behind the same subscription gate; never in
`dist/site`, `dist/app` or `dist/aircraft-atlas.html`. No number in them (validate:content).

### Measured (Node; the scripted test pilot, seed 1)
- m9 full flight, cold and dark to secure: every phase in order, no step moves the aircraft more than 1 m; the
  walk-around's defect `pitot_blocked`; 96 points, grade A (two after-start / run-up items missed, −2 each);
  `hold_short` −30.2 ft, `runup_check` 2, `takeoff_vy` 76.4 KIAS, `pattern_alt` 1507.9 ft, `approach_spd` 67.1,
  touchdown 68.8 ft past the aim point at 1.8 ft/s; logbook XSDR → XSDR, 0.2 h Hobbs, 292 s in the air, 1 landing,
  secured. ≈ 700 s of flight in ≈ 23 s of wall time (one core).
- m5a with no flare and idle from 30 ft: 12.4 ft/s, `hard_landing` −20; from 60 ft it is a crash (16.6 ft/s).
- m6: the engine stops at 500.3 ft AGL in the climb; best glide judged over 1435 samples, worst 57.8 KIAS (a brief
  stretch under the band), `chk.em_fail_after_to` 4 items missed by the script; 92 points, A.
- m1 with the nav lights left off, aids "all": one coach line (`item_waiting`, target `nav_lights`, 56 s), one aid,
  98 points, A; aids "some" / "none": no line.
- The Node suite (`tests/sim/index.mjs`): 1444 tests, all pass (1419 before this part, + 14 mission, + 11 assist).

### Not done in lane A part 2
The page side (mission menu, briefing, checklist panel, coach line, «خذني إليه» camera move, debrief, logbook storage),
the aid-level setting in `site/v2/flight/settings.js` (the UI lane owns that file now), the debrief tips' texts, the
radio phrase templates and the walk-around item texts. m8 is checked from made-up snapshots, not flown end to end in Node.
`oil_low` has no oil-quantity model: it is graded only.

## Phase 6 / lane A: the review fixes (A-1 to A-6, C-1; «إضافة» paragraphs under ق150, ق151, ق153, ق154, ق156, ق157)
### `sim/score.js`
- `criterionRows(d, ctx = {}, acs = d.acs) → [row ids]`: every values row that decides a criterion: its `acs.*` row, its
  `limit` row, and the target / threshold / window rows (`rows` of the definition; `pattern_spd` names
  `game.pattern.downwind_kias` only when the mission gives no `ctx.pattern_kias`). Softening rows (grace, capture, the
  approach floor, the oil rise time) are not listed: they only lessen a deduction.
- A criterion's result has `verified = !!acs && every criterionRows row verified`, and `unverified: [ids]` when some are
  not; an unverified criterion still passes or fails but deducts 0 and gives a coach line (ق150 «إضافة A-3»). Today:
  `pattern_spd`, `touchdown_sink` (`limit.sink_fps`), `brake_check` (`score.brake_check_s`, `score.brake_min`,
  `score.taxi_moving_kt`) and `runup_check` (`game.mission.runup_rpm_tol`, `game.mission.mag_check_s`).
- `stall` is spared (`rule_id: "flare_stall"`, coach, 0 deducted) in the phases `final`, `final_short`, `landing`,
  `landing_short`, `glide` at or below `score.stall_flare_agl_ft` (new row, 5 ft, «قيمة لعبة», `verified:false`); the
  height is the last `sample()`'s `agl_ft` (the mission samples every update). `scoreIssues` checks the new row.
- `chk` criteria: `items.preset` (the lists' preset items) is a note, like `unconfirmed`.
### `sim/checklist.js` and `data/checklists.json`
- New event `item_preset { item }`: an auto item whose expect held the dwell as the cursor but was never seen otherwise
  since its list opened (nobody set it). It no longer holds the cursor; it is done only by `tick(item)`; `state().items[]`
  carries `preset`; `list_closed` carries `preset: [ids]` (not missed). A list with a preset item is not `done` until the
  pilot ticks it.
- `structure.final_lists` (`["securing"]`): in such a list a done auto item whose expect turns false is undone
  (`item_undone { item }`) and waits again, and a preset item turned false waits again; the close judges the state then.
  `runnerIssues` checks the ids.
### `sim/mission.js`
- The run-up at any hold-short line of the departure runway (`holdsOf(apt, R)`: every `hold_short` whose `rwy` lists the
  runway's id); with the run-up skipped (lined up on the runway, the before_takeoff gate true and the runup gate false),
  taxi goes on to before_takeoff: `runup_check` 0 and `hold_short` positive (past the line).
- A go-around goes back to `crosswind` when the phase list has it, else `approach`, else there is none (a failure's
  `then` list without a circuit stays in the landing).
- `secured()`: engine stopped (rpm ≤ 1), mags, battery and alternator OFF, parking brake SET, mixture ≤
  `eng.mix_cutoff_pos`. It gates `secure`, `install` (refused `not_secure`), `done` and the logbook stamp.
- The logbook's `landings` counts every touchdown after a liftoff; at the merge it takes lane B's flight timer
  (`sim/logbook.js`, `game.log_min_air_s`) instead (C-1; a `todo` test in `tests/sim/mission.test.mjs` until then).

## Phase 6, lane B part 1 (carry-overs and night lights)

Decisions ق160–ق164 (ق150–ق159 belong to lane A). Files: `site/v2/flight/displays.js`, `site/v2/flight/mfd_av.js` (ق160),
`site/v2/flight/perf.js` (`createSlowWatch`, ق161), `site/v2/flight/freeflight.js` and `main.js` (ق162),
`site/v2/flight/flight.css` and the header of `controls.js` (ق163), `sim/airfield_lights.js` (new, pure), the
`standards.lights` block of `data/world.json`, `site/v2/flight/world_geom.js` (`lampPx`, `lampAlpha`), `world.js`,
`settings.js` (`time`) and `main.js` (ق164). Value rows: `game.slow_ratio` 0.9 and `game.slow_s` 2 (`data/c172s-training-values.json`,
«قيمة لعبة», verified false). New Node tests: `tests/sim/display_rate.test.mjs` (5), `tests/sim/slow_watch.test.mjs` (5),
`tests/sim/airfield_lights.test.mjs` (6), and new tests or assertions in `freeflight.test.mjs`, `world_std.test.mjs`,
`world_geom.test.mjs`, `flight_settings.test.mjs`. Browser: `tests/flight_free_test.js` (slow badge, toasts, overlay,
night), `tests/flight_perf_test.js` (the PFD/MFD share, a poked MFD paint). No new browser test file; `check.sh` unchanged.

### Display redraw rate (ق160)
- `displays.tick(nowMs, view)` paints the PFD at most 15 times a second and the MFD at most 10, never both in one call. The PFD's
  rate was 30 until phase 2 of the real cockpit: the owner asked for the display textures to be uploaded 10 to 15 times a second. The
  GI 275 and the mechanical dials went from 30 to 15 with it (the compass and the AoA were at 15). At 60 frames a second the PFD's picture is 33 ms old on
  average and 83 ms at worst (17 and 50 before), so in a roll of 20 degrees a second the horizon is under a degree behind on
  average. A late PFD counts three times a late MFD, so on 10 frames a second it still gets two turns of three.
  The numbers of the paragraph below are of the old rates.
  New: when both are due, the one furthest behind its own period goes first, so at 4–10 frames a second the PFD paints
  about 2.4–2.6 times as often as the MFD (final run of `flight_perf_test.js`: 2.42–2.63 : 1, the cockpit eye at 5–10
  frames a second; before: 1:1, they took turns).
- `displays.poke(first?)` (`"pfd"` or `"mfd"` first, the other after): the next tick repaints a poked screen whose drawing
  changed whatever its period (still one big screen a call). `main.js` pokes from `input()` (the bezel's own screen first)
  and from the `__flight` press/set/turn/move hooks. A poked screen whose drawing did not change is left to its period.
  `stats().pfd|mfd.poked` counts the paints that answered a poke.
- `mfd_av.js`: the terrain raster reads each cell's height at its centre snapped to a one-cell world grid and keeps the
  heights between paints (the map only redraws heights when it pans past a cell).

### Slow-motion badge (ق161)
- `createSlowWatch({ ratio, holdS, winS })` (`perf.js`, pure): `update(simS, realS)` with each frame's flight time (steps ×
  STEP) and real time (the frame interval, not capped) → `{ slow, ratio }`; slow once flight/real over the last `winS`
  (`SLOW_WIN_S` 0.5 s) has stayed under `ratio` for `holdS` seconds without a break; `reset()` on pause, hidden page, the
  rotate message and a restart.
- `main.js`: `<p class="fl-slow" data-slow role="status">` «الطيران أبطأ من الحقيقي» in the flight bar (English in
  `data-en`), hidden over the crash and rotate overlays; `state().fly.slow`.

### Toasts and LOW VOLTS at the running starts (ق162)
- Cause (measured in Node): the teleport closes the throttle, the engine idles at 594 RPM, the alternator (`sys.alt_rpm`, a
  game row) gives 2.5 A against 14.7 A of load, the bus falls under `elec.low_volts` (24.5 V) in about 2.5 s. The IM says a
  real one does the same at low RPM with a load, so the physics stays.
- `freeStarts()` gains `thr`: `"ground"` for `ramp_run` and `hold` (the systems' running-start throttle, the middle of
  `engine.ground_rpm`: 895 RPM, 28 V, no LOW VOLTS, 9 mm of creep in 20 s against the parking brake), `"idle"` for `lineup`
  (it must stand at the threshold with the brakes released; 900 RPM would roll 38 m in 20 s). LOW VOLTS shows on the PFD
  there, as in the aircraft.
- `main.js`: `S.quiet` after a flight start: no annunciation toast until the player taps, clicks or presses a key.
  `hushToasts()` clears the toast on show when the crash screen or the rotate message opens, and no news is told while
  they show. `state().fly.quiet`.

### Touch overlay layout (ق163)
- `flight.css` only: the yoke pad (see-through, its label on a small chip) sits in the top corner of the hand's side over
  the windshield; «ثبّت» moved into the column under «أدوات»; a stage under 520 px high and at least 480 px wide puts the
  rudder strip beside the levers with its foot at 46 % of the stage height, over the glareshield. Every control stays
  ≥ 44 px; logical properties only.
- Hit buttons whose centre is under the overlay, eye view, lined up on 27, overlay shown (`flight_free_test.js` asserts
  0 covered on the right hand at the three sizes and no overlay control under 44 px; the old layout fails all three):

  | Stage | Right hand, before | Right hand, after | Left hand, before | Left hand, after |
  |---|---|---|---|---|
  | 844x390 | 8 of 14 answer | 14 of 14 | 9 of 14 | 10 of 14 |
  | 915x412 | 10 of 15 | 15 of 15 | 10 of 15 | 12 of 15 |
  | 1280x800 | 33 of 35 | 35 of 35 | not measured | not measured |

  The left hand on a phone still covers some: the levers' column then lies over the MFD's bezel («أدوات» hides the
  overlay, ق126).

### Airfield lights (ق164)
- `sim/airfield_lights.js` (pure: imports only `sim/atmosphere.js`; no JSON import, no three.js, no DOM, no clock, no
  randomness; inputs frozen in the test):
  - `airportLights(apt, std)` → `{ apt, runways: [report], lights }`; `airfieldLights(world, std)` → every airport's lights.
  - A light: `{ apt, kind: "rwy_edge" | "rwy_thr" | "twy_edge", ref, sys, pos_w: [x, y, z], flush, colour, faces: [{ n: [x, z], colour }] }`.
    `lightColour(light, eye_w)` → the colour of the first face whose normal points at the eye, else `colour`.
  - A runway report: `{ id, sys, cat, n_side, s_ft, gap_max_ft, omitted, flush, caution, thr_n, thr_flush }`.
  - `edgeSpacing(len_ft, max_ft)` → `{ n, s_ft }` (fewest equal intervals ≤ max); `twySpacing(len_ft, table)` → `{ n, s_ft, max_ft }`
    (Table 2-1: N = ceil(L / max) + 1).
- The rules (AC 150/5340-30J, every number a row of `world.standards.lights` with doc, paragraph and `verified`):
  - System by the runway's higher end category: precision → HIRL, nonprecision → MIRL, visual → LIRL (§2.2).
  - Threshold/end lights 10 ft before each threshold, groups of 4 on an instrument runway and 3 on a visual one, 10 ft
    apart, the outer light in line with the edge line; green outward, red toward the runway; a group with any light on
    other pavement is all in pavement (§2.3.2).
  - Edge lights white, 2 ft outside the pavement, from threshold line to threshold line at the fewest intervals ≤ 200 ft;
    a light on a taxiway or apron is left out while the gap on that side stays ≤ 400 ft, else kept in pavement; on MIRL and
    HIRL the last min(2000 ft, L/2) toward each instrument end shows yellow toward that end (§2.3.1).
  - Taxiway and apron edges blue, 2 ft outside the pavement, spacing by Table 2-1 (two edges 50/50/100/200 ft, one edge
    50/50/50/100 ft by length band), opposite sides aligned over their common part, clear of other pavement, of the runway
    box (edge line + 3 ft) and 10 ft past the end lights (§2.5).
  - Game rows («قيمة لعبة», verified false): `rwy_h_in` 14 (fixture height; AC 150/5345-46 not read), `dedupe_ft` 10,
    `lit_times` ["dusk", "night"], `dot_rel` (LIRL 0.6, MIRL 0.8, HIRL 1, MITL 0.55).
  - Today: XSDR HIRL 25/24 edge lights a side (one left out on A2, largest gap 386 ft), 10 yellow a side at each end, both
    threshold groups in pavement, 105 taxiway lights; XNKL MIRL, yellow only toward 05, 23 taxiway lights; XJBL LIRL, groups
    of 3, no yellow, 23 taxiway lights. 321 lights in all.
- `world.js`: one `THREE.Points` named `"airfield-lights"` with the PAPI's dot shader (`dotMat`), `renderOrder` 5, hidden
  and not updated by day. `world.setTime(name)` turns it on for `lit_times`. Each frame while on: positions rewritten only
  when the floating origin moves; per light the colour toward the eye, `lampPx(dist_m, viewportH, rel)` (2.5–8 px, full at
  120 m, at least 2 px) and `lampAlpha(dist_m, vis_m, far_m)` (haze transmission^0.35, faded over the last 15 % of the far
  plane); lights of an airport whose group is hidden get alpha 0. `world.stats().lamps = { n, on, lit, seen: { colour: count } }`.
- `settings.js`: `time` ∈ `day | dusk | night` (default `day`; a stored v:1 key without it reads `day`), a `<select name="time">`
  fieldset «الوقت». `main.js`: `S.time`, `createWorld({ time })`, `setTimeOfDay(t)` on a settings change (the world's
  `setTime`, and the cockpit's two lights `cockpit-ambient` / `cockpit-sun` scaled by `COCKPIT_LIGHT` day 1, dusk 0.6,
  night 0.3, a UI factor); `state().fly.time`.

### Measured (Chromium, SwiftShader: software WebGL and canvas, not GPU or phone numbers)
- ق160, CPU ×4, 2D raster stubbed: MFD paint JS avg ms phone lineup 3.80 → 2.63, cruise 3.32 → 3.22; desktop lineup
  4.54 → 3.14, cruise 3.46 → 3.54. Displays stage p95 ms 7.88 → 5.99, 8.46 → 7.36, 10.05 → 9.14, 8.2 → 8.08. Paints in
  8 s: phone PFD/MFD 42/41 → 61/23, desktop 17/18 → 27/10. sim + displays p95 in a 60 fps frame is still 10.35–12.11 ms with the
  raster stubbed and 11.93–13.46 ms with the software canvas in the final run: the 6 ms budget stays missed. A poked MFD
  paints on the next frame in all four perf runs (1 poked paint each).
- ق161: with 120 ms frames the badge is hidden at 1 s, shown at 3.5 s, gone 1.5 s after the frames recover.
- ق164 at 1280x800 high, night, 3 NM final: 250 of 321 lights drawn (red 16, green 16, yellow 40, white 50, blue 128),
  34 draw calls (world 13) and 77,664 triangles against 33 calls and the same triangles by day: +1 draw call, 0
  triangles. Chase 29 calls, 85,979 triangles. Phone 844x390 eye 36 calls, 30,288 triangles. Night lineup 34 calls,
  83,424 triangles. 0 console errors, 0 requests to another host.

### Not done in this part
No rotating beacon (§2.2 asks for one), approach lights, centreline or touchdown-zone lights, taxiway centreline lights,
runway guard lights, aircraft navigation/landing lights, pilot-controlled lighting; no panel or flood light in the cockpit
(the night cockpit is the two scene lights dimmed); the night sky and terrain are the Phase 5 `TIMES` palette. The left
hand on a phone still has hit buttons under the overlay. The JS budget (sim + displays < 6 ms at p95) is still missed.
No number here comes from a real GPU or phone.

## Phase 6, lane B part 2 (logbook, walk-around, radio calls)

Decisions ق165–ق169. Three parts, each its own commit with its tests: the logbook (M6, ق165), the preflight walk-around
(M7, ق166) and the radio calls (M8, ق167–ق169). The pure cores (`sim/logbook.js`, `sim/walkaround.js`, `sim/radio_calls.js`)
import no JSON, three.js, DOM, clock or randomness, and none of them imports lane A's modules (`sim/checklist.js`,
`sim/score.js`, `sim/mission.js`, `sim/assist.js`): a mission hands them ids and results. Value rows (all «قيمة لعبة»,
verified false): `game.log_min_air_s` 10 s, `cam.walk_m` [5.5, 1.6] m, `game.walk.oil_qt` [7, 4] qt, `game.radio.reply_s`
2 s, `game.radio.ptt_min_s` 1 s. Paid text: two new keys of `content/c172/cockpit-modes.json`, `flight_walk` and
`flight_radio`, served only by `GET /api/cockpit/1` (one line each in `tools/pages/paid.mjs`, in the file's key order:
… `failures`, `flight_walk`, `flight_radio`, `mfd_checklists`); their Arabic fields are in the leak tripwire
(`tests/lib/leak.cjs`: `walk_*_ar`, `radio_intro_ar`, `radio_tx_ar`, `radio_why_ar`) and their English siblings are probed
by `tests/security_test.mjs` (26 paid English keys). The tests use placeholder words (as `flight_cockpit_test.js` does for
`mfd_checklists`); no paid word is copied into a doc, a page or a test.

### Logbook (M6, ق165)
- `sim/logbook.js` (pure):
  - `createFlightTimer({ minAirS, t, onGround, hobbs_h })` → `{ update({ t, hobbs_h, events }), finish(t), asOf(t), times(), serialize(), restore(o) }`.
    `asOf(t)` = what `finish(t)` would give, the clock left running (a flight written while it may still go on).
    Engine hours = the forward movement of `sys.out.eng.hobbs_h` (a meter that goes back, after «أعد» or an air start, starts a
    new base). Air time runs from a `liftoff` event of the loop to the next `touchdown`. An air stretch shorter than
    `game.log_min_air_s` adds air time but no landing; a landing counts once the flight goes on after it or ends without a
    crash. `finish(t)` → `{ hobbs_h, air_h, landings, crashed }`.
  - `buildEntry({ date, mission, dep, arr, times, result, stamp })` → one entry `{ date, mission, dep, arr, hobbs_h, air_h,
    landings, grade, points, crashed, stamp, criteria }` (throws on a bad ISO date or mission id `^[a-z0-9_]{1,40}$`; an
    airport not `^[A-Z0-9]{2,6}$` is null; `result` = lane A's `sim/score.js` result `{ points, grade, criteria }` or null for a
    free flight; criteria kept short: `{ id, pass?, ded?, val?, lim?, rule? }`, at most `CRIT_MAX` 40; a crashed flight never
    earns its stamp).
  - `addFlight(summary, entry, prev?)` → a new summary `{ v: 1, missions: { id: { best, points, n, hobbs_h, air_h, landings, stamp? } },
    total: { n, hobbs_h, air_h, landings }, last: [LAST_N 10 newest], student? }`; best grade by `GRADES` S > A > B > C, then
    points; at most `MISSIONS_MAX` 32 mission rows (a 33rd still counts in the totals); the JSON stays under `SUMMARY_MAX`
    8192 characters (it rides in every progress PUT, ق21). `setStudent(summary, { name, call })`, `addEntry(log, entry, prev?)`
    (at most `LOG_MAX` 200, the oldest go first), `checkSummary`, `checkLog`, `parseStored`, `parseProgress`, `legacyRows`.
- `site/v2/flight/logbook.js`: `createLogbook({ storage = localStorage, P })` →
  - `read()` → `{ summary, entries, legacy, state: { progress, flight, log }, caps }` (each state `"empty" | "ok" | "corrupt"`);
  - `record({ date, mission, dep, arr, times, result, stamp }, prev?)` → `{ entry, summary: { ok, why? }, log: { ok, why? } }`
    (`why`: `progress_corrupt`, `flight_corrupt`, `log_corrupt`, `storage`); `prev` = `record()`'s answer for the same flight before it
    went on: its entry is replaced where it was taken, and the flight is not counted again (a `prev` no longer there = a new flight);
  - `setStudent({ name, call })` → bool; `timer(o)` = `createFlightTimer` with the values file's `minAirS`; `keys`.
  - Stores: the summary is the field `flight` of `birjis-v2-progress` (the other fields are `common.js`'s and are written back
    as read, from a fresh read right before the write); the detailed log is `birjis-flight-log` `{ v: 1, entries }`, local
    only. `atlas-fly-best` and `birjis-xp` (the old app) are read as raw strings for «من التطبيق القديم» rows and never
    written or removed. Every read and write is in try/catch; a key that does not parse or does not have its shape is
    «corrupt»: ignored, never written over.
- `site/v2/flight/logbook_view.js`: `logbookHTML(book, { titles, order, idPrefix })` / `renderLogbook(el, book, opts)`: the
  mission table, the totals, the last flights and the old rows; Arabic HTML, numbers and idents in `<bdi dir="ltr">`.
- Not wired into the flight page yet: the core step calls `timer()` at a start, `update()` every frame with the loop's
  drained events, `finish()` and `record()` at shutdown, «خروج» or the crash screen.

### Walk-around (M7, ق166)
- `sim/walkaround.js` (pure): `AREAS` (5: `cabin`, `tail`, `wing_r`, `nose`, `wing_l`, each with the walker's azimuth),
  `POINTS` (25, the IM's exterior-inspection order inside each area; each `{ id, area, name_ar, name_en, at: { node, box?,
  pick }, items, show }` with `at` naming a node of `site/v2/viewer/model.js`), `ITEMS` (covers `pitot_cover`,
  `tiedown_tail`, `tiedown_r`, `tiedown_l`, `chocks`; defects `fuel_water`, `oil_low`, `pitot_blocked`; each with its point,
  its act and its effect: `hold` = the loop's chocks, `fail` = a failure of `sim/systems.js`), `ACTS`, `pickItems(rng, { n,
  pool, avoid })`.
- `createWalkaround({ items, onEvent })` → `setItems(ids)` (unknown id throws; marks and acts start over), `clear()`,
  `items()`, `present(id)`, `mark(pointId, "ok" | "issue")` → event `walk_mark { point, area, verdict, items, correct, first,
  areaDone }`, `act(pointId, itemId)` → event `walk_act { point, area, item, act, kind_, areaDone }` or null,
  `holds()` → `{ wheels, fails }`, `state()`, `result()` → `{ total, marked, correct, missed, wrong, left, complete }`,
  `events()` (drains), `serialize()` / `restore(s)`.
- `site/v2/flight/walkaround.js` `createWalkUI(...)`: the walker on foot (`extcam.setWalk`, `cam.walk_m`), each point a
  44 px button over the exterior model (`exterior.anchor()` + `walk_view.js project/spread`, at least `MIN_PX` 48 apart, a
  leader line past `LEADER_PX` 6), a card per point (paid words, a fuel-sample or dipstick drawing, «سليم» / «فيه مشكلة», the
  item's act), the covers drawn on the model (a red pitot cover with its streamer, two chocks, the tie-down ropes).
  The bar's area arrows are `.dir-icon` written as in English (← previous, → next) and mirrored by `base.css` in RTL.
- `main.js`: a flight-bar button shown on the ground at under `WALK_GS_KT` 1 kt and `WALK_RPM` 50; a free flight plants the
  five covers and one defect drawn with `createRng(SEED * WALK_SEED_K + n)` (never the last walk's); while the page owns the
  items (`own(true)`) their effects are applied (`loop.setChocks`, `sys.fail("pitot_blocked")`). One card over the scene at
  a time (the walk closes the radio and the other way round).
- Hook: `window.__flight.walk = { open, close, isOpen, area, card, setArea(i), openCard(id), setItems(ids), clear, items,
  state, result, holds, events() (drains), on(fn) → off, own(on?) }`. A mission plants its own with `setItems(ids)` and
  turns `own(false)` when it applies the effects itself.

### Radio calls (M8, ق167–ق169)
- `sim/radio_calls.js` (pure; imports only `FREQ_TOL_KHZ` 2 from `sim/radios.js`, now exported):
  - `CALLSIGN` `{ type: "Cessna", reg: "XBJ" }` (fictional), `LOG_N` 12, `SLOTS` (`station`, `callsign`, `loc`, `rwy`,
    `twy`, `route`, `field`, `gnd_freq`, `wind`).
  - `CALLS` (14): towered `taxi_req` (to ground), `ready`, `crosswind`, `downwind`, `base`, `final`, `clear_rwy` (to the
    tower); a field without a working tower: `ctaf_taxi`, `unicom_req`, `ctaf_depart`, `ctaf_downwind`, `ctaf_base`,
    `ctaf_final`, `ctaf_clear`. Each `{ to, kind, slots, reply, ground, name_ar, name_en }`. `REPLIES` (7): `taxi_clr`,
    `takeoff_clr`, `roger`, `report_base`, `land_clr`, `contact_gnd`, `unicom_adv`, each `{ from, slots }`.
  - Spoken values adapted from the AIM, chapter 4 (source `AIM` of `content/sources.json`): `spellDigits`, `spellFreq`
    («one two one point eight five»), `spellLetters` (the phonetic alphabet), `spellRunway`, `spellWind` (three digits, then
    the speed digit by digit; «calm»), `spellCallsign`.
  - The field: `fieldOf(world, x_m, z_m)`, `runwayInUse(world, apt)` (its ILS end, else its first, as the free flight's
    starts), `stationsOf(apt, { towerOpen })` → `{ kind, gnd, twr, ctaf, unicom }` (a closed tower: the CTAF on the tower
    frequency, no unicom; a field without a tower: its CTAF, and a unicom on the same frequency), `taxiRoute(apt, rwy)`, `placeOf(apt, x, z)` (`ramp`, `hold`, `runway`, `taxiway`, `away`),
    `callsAt(ctx)`.
  - Words: `fill(template, slots)` (every `{slot}` replaced; an unknown or missing slot throws), `slotsIn(template)`,
    `callSlots` / `replySlots` (English), `callSlotsAr` / `replySlotsAr` (the Arabic page's values).
  - `createRadioCalls({ world, P, callsign })` → `rc`: `setContext({ x_m, z_m, onGround, towerOpen, wind: { dir_deg, kt } })`,
    `select(id)`, `update(t, { ptt, tx: { on, com, mhz }, com: { powered } })` (from the systems' `out.av.radio.tx` every
    frame), `messages(t, textOf)` → the loop's `radioMessages` `[{ mhz, text, t, dur_s }]`, `heard(out.audio.heard, t)`,
    `suggest()`, `info()`, `selected`, `transmitting`, `base`, `station`, `log()`, `slotsOf(id)` → `{ en, ar }`, `events()`
    (drains), `state()`, `serialize()` / `restore(s)`.
  - Events: `radio_call { n, t, id, mhz, to, heard, why, dur_s }` at each PTT release, `why` ∈ `ok`, `no_power` (the COM
    has no power), `no_tx` (nothing went out), `no_call` (no call chosen), `no_station` (no station for it here),
    `wrong_freq` (out on a frequency more than 2 kHz from the station's), `short` (held under `game.radio.ptt_min_s`, a tap
    included); `radio_heard { n, id, mhz, com }` once a reply is in `out.audio.heard`; `radio_missed` when a reply ends
    unheard (its log entry: `not_heard`). An `ok` call with a reply puts it due `game.radio.reply_s` later.
- Reception is the radios' own: the reply is a loop `radioMessage` on the station's frequency, so `sim/radios.js` plays it
  only on a powered COM whose active frequency is within 2 kHz, through the audio panel. The call goes out only while a
  real PTT (`radio.ptt`, `radio.ptt_left`, `radio.ptt_hand`) is held and the transmitting COM has power.
- `site/v2/flight/radio_view.js`: `fmtMHz` (null = «—»), `AR`, `WHY_AR`, `sayText(texts, kind, id, slots)` → `{ en, ar, why }`
  (the paid templates filled; null before they arrive), `radioCardHTML(o)`, `radioLogHTML(entries, texts)`.
- `main.js`: `PTT_KEYS` (the control rows whose state is `radio.ptt*`), `PTT_ID` `"ptt"`. The bar's radio button opens
  `section.fl-radio` in the stage (`dir="rtl"`, `role="region"`): the field and the station with its frequency, the active
  COM against it, the tower open/closed toggle, the calls (the suggested one marked «التالي»), the chosen phrase (English in
  `dir="ltr"`, then its meaning and why), a sticky hold-to-talk key (pointer capture; Space/Enter; it holds the cockpit's
  `ptt` through `input("press"/"release")`), the result line and the log. The card is not rewritten while the key is held;
  focus stays on the element it was on; Escape and the close key close it and return focus to the bar button. The context
  is refreshed every 0.5 s of flight time (the wind from `loop.env`).
- Hook: `window.__flight.radio = { open(), close(), isOpen, info(), select(id), selected, suggest(), log(), state(),
  events() (drains), on(fn) → off, tower(open?), messages(), ptt: "ptt", words() }`.

### Tests
- Node: `tests/sim/logbook.test.mjs` (9), `tests/sim/walkaround.test.mjs` (8), `tests/sim/radio_calls.test.mjs` (11: the
  spoken values; the fields, stations, runway, route and place; the calls, their slots and answers; a call heard; the calls
  not heard (wrong frequency, no power, a short press and a one-frame tap, no call chosen, a reply the COM is not tuned to);
  the CTAF and the unicom; the next call and serialize/restore; the value rows; the paid words' keys and slots; the card;
  purity).
- Browser (serve `dist/site`, so build first): `tests/flight_walk_test.js` (264 checks) and `tests/flight_radio_test.js`
  (49 checks), each at 1280x800 with the mouse and 844x390 with touch, no console error, no other host; both in `check.sh`.
- `npm run test:security` (SECURITY OK, 293 checks; 186 walk probes, 116 radio probes, none found in `dist/site` or
  `dist/aircraft-atlas.html`), `npm run validate:content` (0 errors, `en_missing` 0/14206).

### Not done in this part
The logbook is not shown or recorded by the flight page yet (the core step wires it with lane A's score). The walk's
markers on a phone are pushed into a column beside an open card. The radio has no other traffic, no ATIS broadcast,
no readback check, no voice; the tower is open or closed by a toggle, not by a schedule; the wind in the unicom's answer is
the world's true direction, not magnetic. The radio texts are drafts not yet reviewed by a pilot.

## Phase 6, lane B: the review fixes (B-1 to B-3; «إضافة» paragraphs under ق160, ق162, ق166)
- `displays.js` (B-1): a screen that won the last `tick` by a poke does not win the next one while the other screen wants
  a paint (due, or poked, with a changed drawing): inputs every frame on one bezel alternate the two screens instead of
  freezing the other. `stats().pfd|mfd.poked` counts every paint of a poked screen. New export
  `pokeFirst(control) → "pfd" | "mfd"`: `"mfd"` for the MFD bezel's own keys and knobs (`group` `mfd_*`), `"pfd"` for every
  other control and for the bezel knobs that set what the PFD shows (`hdg`, `alt_sel`, `alt_sel_outer`, `mfd_crs`,
  `mfd_baro`); `main.js` `pokeScreens(id)` uses it.
- `controls.js` (B-2): `createInputModel().tick()` → `{ sets, action, acted }`, `acted` = the gamepad was used this frame (a
  stick past `GP_DEAD`, a brake trigger or a button; false with no pad or `settings.gamepad` false). `createControls(opts)`
  takes `opts.onActed()`, called on such a frame; `main.js` clears `S.quiet` there (ق162: a gamepad-only player acts too).
- `main.js` (B-3): `walkClose(toSeat = true, tell = true)`: when covers are still on (`walk.result().left` of kind `cover`),
  a toast «ما زال على الطائرة: ...» names them (not on a restart, nor over the crash or rotate overlays); the walk button
  carries their count in `data-left` (a CSS badge, `flight.css`) and in its `aria-label`, removed once they are off.


## Phase 6, core (mission screens)

Decisions ق170–ق176. Lane A's missions (`sim/mission.js`, `sim/assist.js`, `sim/score.js`, `sim/checklist.js`) and lane B's
logbook, walk-around and radio are wired into `/c172/flight/` (`site/v2/flight/main.js`). Everything new is behind the same
`gate()` as free flight, unchanged: a visitor sees the lock and `/account/?buy=1`. The paid texts are only READ (dot access)
from the `/api/cockpit/1` answer (`modes.flight_game`, `modes.mfd_checklists`), loaded once by `modesOnce()` and only on the
mission screens; without them every screen shows a placeholder line and works. No new value row, no new paid key.

### Routes (ق170)
| Hash | Screen | Visitor / before the sign-in answer |
|---|---|---|
| `#missions` | the ladder (start page) | the start page with the locks |
| `#mission-<id>` | the briefing (start page); a mission still locked → `#missions` | the start page |
| `#logbook` | lane B's `logbookHTML` (start page) | the start page |
| `#play-<id>` | the flight screen running the mission; locked → `#mission-<id>` | the start page, no `/api/cockpit/1` |

Links of the start page (`a[data-nav]`, the ladder's rows) push a history entry and redraw (`nav(hash)`); `popstate` →
`route()`. A new screen (another address than the one drawn last; each briefing is its own, `brief:<id>`) focuses its heading
and scrolls `#flight` to its top below the sticky header (`scroll-margin-block-start: 72px`); the same screen drawn again (the
sign-in answer, the briefing's texts arriving) keeps the focus where it was. `misHash(h, "mission"|"play")` accepts only a graded mission id of `data/missions.json`. On the flight screen of a
mission `S.hash = "#play-<id>"` and `S.back = "#mission-<id>"`: «خروج» (and the debrief's «خروج») leave to the briefing.

### Start page (ق171)
Cards, in order: «القمرة» (`[data-enter]`, free to explore), «المهمات» (`[data-card="missions"]`: done/total, link to the
ladder), «رحلة كاملة» (`[data-card="full"]`: mission `m9_full` by its own `unlock`), «طيران حر» (unchanged, `.fl-free`),
«دفتر الطيار» (`[data-card="logbook"]`: flights and landings in this browser). The ladder (`mission_view.js` `ladderHTML`):
the 13 graded missions in file order as `ol.fl-mis-list > li > a.fl-mis[data-mission]` (open) or
`div.fl-mis[aria-disabled="true"]` (locked, with «بعد «…» بدرجة X أو أعلى»); each row: number, title (`data-en` the English
title), a sub line (crosswind kt, or start and place), the best grade and attempts from the logbook summary. Open =
`unlocked(MISSIONS, id, grades)` with the logbook's best grades.

### Briefing (ق172)
`briefHTML({ def, P, texts, mfd, setup, qnh_inhg, time, aids, ctx, attempt })`: mission number and attempt, title, the goal
(`texts.missions[id].fg_brief_ar`, else `[data-placeholder]`), the weather and start (`createMission(...).setup().wind`,
`FIELD_QNH`, the settings' `time`, the start's systems and place), «كيف تُقيَّم»: `mainCriteria(def)` = the mission's own
first three criteria (not `@limits`) with `ruleHTML(id, P, ctx)` (numbers from `acs.*` / `score.*` rows, Latin in
`<bdi dir="ltr">`; an unverified row → «ملاحظة فقط»), a «N more» line and one `@limits` line; the aid levels
(`input[name="aids"]`, saved to the settings on change); `[data-go]` «ابدأ» and «كل المهمات». `ctxOf(def)` gives the
pattern altitude of its airport and its cruise altitude.

### Play (ق173)
`enter({ mission: id, attempt, aids })` → `openCockpit` with `S.mis`. The five cockpit modes are hidden in a mission
(`.fl-modesroot[hidden]`). New DOM on the flight screen:
- `.fl-stage > .fl-mstack` (keeps the stage's `dir="ltr"`, z 4, pointer-events none but its button): `.fl-mtop[dir=rtl]`
  (`topHTML({ phase, itemHtml, take, walk, paused })`: phase name, current item = `itemHTML(current())` from
  `mfd_checklists.lines[item].chk_line_ar` or the control's public name, or «الجولة: n/25 نقطة»; `[data-take]`
  «خذني إليه»), `.fl-chip[dir=rtl]`, `p.fl-coach[dir=rtl][data-cls]` (`coachHTML(line, texts)` from
  `flight_game.coach[rule].fg_line_ar`, shown `COACH_MS` 6 s). Top corner away from the yoke pad; hidden while the walk or
  radio card is open. Phone landscape (`max-height: 480px`): after the levers' column (110 px), before the pad's column,
  above the rudder strip; the top bar one row; the chip hidden while the coach speaks; the coach clamped to two lines.
- `.fl-panel > section.fl-mpanel` (above the hidden modes): `progressHTML(state)`, the open lists (`chk_panel.js` `missionListsHTML(lists, …)`:
  `.fl-chk-game[data-list] li[data-item][data-done][aria-current]`, `button[data-tick]` for manual items), in the secure
  phase `button[data-install]` (chocks, pitot cover), `button[data-mrestart]`.
- Each frame with steps: `hook.mission.drive(fdmEvents)`; `missionFrame(now)` drains the events (`S.mlog`, at most 500),
  repaints the bar and panel at most every 250 ms when changed, opens the walk-around in the preflight phase.
- «خذني إليه» = `hook.mission.takeMe()` (counts one aid) + cockpit camera + zoom on its control + its card.
  While the loop is held («استكشاف», «قائمة الفحص») the hook's `takeMe()` is null and counts nothing: the page says the mission stands still.
- Walk-around bridge: `walk_mark` of an area not yet seen → `mission.walk(area)`; `walk_act` → `mission.fix(item)`; closing
  the walk-around complete in preflight → `mission.board()`. The mission plants its items (`walk.setItems(covers +
  defect)`) and applies their effects itself (`walkOwn = false`).
- A refused action → a toast (`REFUSE_AR`). Toasts sit at the bottom in a mission; on a phone on its side between the levers'
  column and the yoke pad's column (`inset-inline` 2 x 44 px + gaps from each edge), and the view buttons (`.fl-presets`) keep two
  rows instead of three so the side panel has two rows of 44 px or more.

### Debrief (ق174)
`mission_done` → `finishMission`: the loop pauses, the controls are disabled, the walk/radio/sheets close, `BOOK.record` (ق176),
then `.fl-debrief[role=dialog][aria-modal=true] > .fl-db-box` = `debriefHTML({ def, result, step, self, texts, P, saved, next,
mfd })`. Step `"self"`: three `button[data-self]` (focus on `#flDbT`). Step `"result"`: grade, points/100, the self-rating,
the aids used, `li.fl-db-c[data-crit][data-st="bad"|"note"|"ok"]` (failed first; measured value, limit, rule, deduction),
the quiet limits in one line, one tip (`fg_tip_ar` or a placeholder), the logbook line, `[data-db-again]` «أعد»
(`restartFly()`: attempt + 1, no reload), `[data-db-next]` (next open mission's briefing) or `[data-db-log]`, `[data-db-leave]`.
The crash screen's «أعد» also counts attempt + 1 in a mission.

### Settings (ق175)
`settings.js`: `aids` ∈ `["all", "some", "none"]`, default `"all"`, in `birjis-flight-settings` (same key, new field; a bad
value → default). The sheet has a fieldset `name="aids"`. A mission takes `opts.aids`, else the settings', else its first level.

### Logbook (ق176)
A graded mission is recorded at `mission_done` (`{ date, mission, dep, arr, times: lb, result, stamp: lb.secured }`); a crash or
abort is not. Free flight: `S.ftimer = BOOK.timer({...})` from the start, `update` each frame with the loop's events;
`freeLogEnd()` records mission `"free"` (dep/arr = the airport within 5 NM) at «خروج», «أعد» or another start when `hobbs_h > 0` or
`air_s > 0`. `freeLogSave()` writes the same flight earlier, while it may still go on: at `__ck.hide()`, `pagehide`, a hidden browser tab
and before a list opens over the scene. One flight is one entry: written again after it went on, `record(flight, prev)` changes the entry
of `prev` (the earlier answer) and adds only the difference to the sums; nothing flown since = nothing written.

### Test hook `window.__flight.mission`
`list()` → `[{ id, n, title, open, unlock }]`; `start(id, { attempt, aids })` (a subscriber's; ignores the ladder's lock)
→ true when the mission runs; getters `id`, `attempt`, `aids`; `state()` (drains), `current()`, `events()` (drained, coach
lines included); `top()` → `{ text, take, coach, coachCls, panel }`; `takeMe()`, `tick(item)`, `install(item)`, `walk(area)`,
`fix(item)`, `board()`, `abort()`; `debrief()` → `{ open, step, self, grade, points, saved, next, criteria: [{ id, st }],
text }`; `rate(k)`, `again()`, `next()` (click the debrief's buttons); `logbook()` = `BOOK.read()`.
`__flight.state().fly` gains `mission` (id or null) and `debrief` (bool).

### Pure view module
`site/v2/flight/mission_view.js` (no DOM, no fetch): `ladderHTML`, `briefHTML`, `mainCriteria`, `ruleHTML`, `itemHTML`,
`topHTML`, `coachHTML`, `progressHTML`, `debriefHTML`, word tables (`PHASE_AR/EN`, `LIST_AR`, `CRIT`, `RULE_AR`, `LEVEL_AR`,
`TIME_AR`, `SYS_AR`, `SELF`, `GRADE_AR`). Every text escaped; Latin runs in `<bdi>`; English twins in `data-en` (`en()`).

### Tests
- Node: `tests/sim/mission_view.test.mjs` (7: the ladder, m5a's «بلا ريح جانبية» at 0 kt included; the briefing with and without the paid words; every rule's numbers
  from the rows; the top bar, item, coach and progress; the debrief's order, tip and buttons; the leak tripwire `TRIP` of
  `tests/lib/leak.cjs` over `mission_view.js`, `main.js` and `chk_panel.js`; and the security test's 302 probes of the paid
  `flight_walk` / `flight_radio` sentences over the same three files: the first wording of two start places (final approach, downwind) matched
  three radio fragments, caught by `test:security` in `dist/site`, reworded), `tests/sim/flight_settings.test.mjs` (7, aids added).
- Browser: `tests/flight_mission_test.js` (54 checks; 1280x800 mouse, 844x390 touch, visitor; placeholder paid words from a
  stubbed `/api/cockpit/1`; the mission stack clear of the yoke pad, its column, the levers and the rudder strip; each screen of
  the start page shown from its top below the header, the next briefing after «التالي» on the phone too; the phone's toast clear
  of the controls and its side panel two rows of 44 px or more; no console error, no other host), added to `check.sh`. `tests/flight_cockpit_test.js` expects the five start cards.

### Not done
The radio card is free flight's (ق169), not tied to the mission's phases. The debrief's tip is one per mission, not one per
failed rule. Closing the tab in free flight records nothing. The coach is clamped to two lines on a phone on its side. All
browser numbers are SwiftShader (software WebGL), not GPU or phone numbers.

## Phase 6, core 2 (the full flight in the page; the mission checks)
Decisions ق177–ق179. Test code only: no product file changed in this step.

### The hook test pilot in the page (ق177)
`tests/lib/page_pilot.cjs` (CommonJS, Node side):
- `bundle(ROOT)` → the IIFE text of `tests/sim/lib/pilot.mjs` (esbuild, `globalName: "__pilotLib"`), for `page.addScriptTag`.
- `config(ROOT, plan)` → `C`: the world's places (runway 27's threshold and heading, `tpa_ft`, parking P1, the hold-short line of
  27, taxiways A, A2, A3), the cold flight's method constants unchanged (`GLIDE_DEG`, `AIM_M`, `XWIND_AGL_FT`, `DOWNWIND_Z_M`,
  `BASE_PAST_M`, `FINAL_Z_M`, `ROT_DEG`, `TAXI_THR`, ...), the airframe's tail and main-wheel contacts, `airdata.ball_k`, and
  `plan = { start, afterStart, aim_m, glide, taxiIn, kias }`.
- `script` → a function of `C`; `(${script})(${JSON.stringify(C)})` evaluated in the page sets `window.__mpilot`:
  `run(n)` (at most `n` control ticks; stops at a phase change or the end) → `{ phase, done, over, missionPhase, t, hdg, agl_ft,
  msl_ft, kias, x_m, z_m, gs_kt, rpm, crash }`; `go(phase)`; getters `S` (the phase log, `samples`, the flight model's events,
  `jump` = the largest move of one tick, `kiasAir` with `plan.kias`) and `phase`.
One control tick = one batch of flight controls through `window.__sim.input({ yoke, pedals, throttle, mixture, flaps, park })`,
then `window.__sim.step(4)` (1/30 s), then `window.__sim.events()`. Switches go through `window.__flight.set(id, pos)`, the end
of a held spring position (starter, standby battery TEST) through `window.__flight.sys.release(id)`; the run-up's throttle from
`window.__flight.sys.engine.steadyRpm` in `window.__flight.env.rho`. The mission's state is read with
`window.__flight.mission.state()` every 15 ticks (every tick in the phases that wait on it).
Script phases: `preflight` (battery ON, OFF at 3 s) → `walk` (the test's) → `before_start` → `start` → `hold` | `chocks` →
`taxi_out` → `runup` → `lineup` → `takeoff` → `crosswind` → `downwind` → `base` → `final` → `rollout` → `taxi_clear` |
`stopped` → `shutdown` → `secure` → `install` (the test's) → `wait`; `glide` after an engine failure (`plan.glide`).
A mission is started and paused in one evaluate (`mission.start(id); __sim.pause()`): no real-time frame steps it, so the
flight is the same step for step on every run. While paused the page's controls write nothing (review F2).

`tests/lib/flight_stubs.cjs`: `placeholderModes(ROOT)` → the `/api/cockpit/1` modes with placeholder words under the paid keys
(`mfd_checklists`, `flight_game`, `flight_walk`, `flight_radio`; ids from the public data files), `PAID_ME`, `VISITOR`.

### The full flight (ق178): `tests/flight_full_test.js`
Mission `m9_full`, 1280x800 (or `FULL_VIEW=844x390`, touch), `FULL_TIME=day|dusk|night`, flown `FULL_RUNS` times (default 2)
in fresh browser contexts. The walk-around through `.fl-walk-card [data-wact]` / `[data-wv="ok"]` with every point opened,
boarding by `.fl-walk [data-wend]`; the securing by `.fl-mpanel [data-install="chocks"]` and `[data-install="pitot_cover"]`;
the debrief's `rate("good")`; the logbook before and after `page.reload()`.
Asserted: phases in the order of `data/missions.json`; one `mission_done`, no `mission_failed`; no crash; the largest move of one
control tick under 3 m (no teleport); `preflight_defect`, `preflight_covers`, `hold_short`, `runup_check`, `takeoff_vy`,
`pattern_alt`, `approach_spd`, `touchdown_zone`, `touchdown_sink`, `brake_check` pass; `touchdown_zone.measured` =
`x_from_thr_m / 0.3048 − aiming_start_ft` and `touchdown_sink.measured` = `sink_fps` of the flight model's touchdown event (to
0.05); both magnetos in the run-up; the installs after the shutdown and the stamp after them; the logbook entry (XSDR → XSDR,
stamp, one landing, Hobbs > 0) and the same after a reload; every run's numbers equal (wall time and calendar date aside); no
console error, no other host. `FLIGHT_FULL_JSON=<file>` writes the numbers; `FLIGHT_SHOTS=<dir>` (+ `SHOT_DSF=2`) the pictures
`full-01-walk-defect` … `full-11-logbook`.
Measured (SwiftShader, 2 runs identical): grade A, 96 points, aids 2; sim 694.6 s, about 76 s wall per run.

| criterion | measured | limit |
|---|---|---|
| preflight_defect | 1 (pitot_blocked put right) | 1 |
| preflight_covers | 0 | 0 |
| brake_check | 0 s | 10 s |
| hold_short | −30.2 ft | ≤ 0 |
| runup_check | 2 (drops 47.7 / 43.5 RPM at 1796.1) | 2 |
| takeoff_vy | 76.4 kt | 68.9–83.9 |
| pattern_alt | 1507.9 ft | 1500–1700 |
| pattern_spd | 73.7 kt | 70–90 |
| approach_spd | 67.1 kt | 55–80 |
| touchdown_zone | 69.2 ft past the aim point | 0–400 |
| touchdown_sink | 1.8 ft/s | 8.6 |
| chk.after_start, chk.runup | 1 item missed each (−2, −2) | 0 |

Touchdown 1089.2 ft past the threshold, 1.84 ft/s, 49.8 KIAS, 0.61 m left of the centreline; Hobbs 0.2 h, 292 s in the air
(0.1 h), one landing, stamped.

### The mission checks (ق179): `tests/flight_mission_test.js`, added blocks
- 1280x800 with a seeded `birjis-v2-progress.flight` (grade C for every graded mission): each of the 13 missions opens
  `#mission-<id>` (heading = `title_ar`, the placeholder goal, its criteria), «ابدأ» starts it at its first phase in
  `#play-<id>`, «خروج» back. m1 from cold and dark with the pilot (`start: "before_start", afterStart: "hold"`): the engine
  running, checklist `item_done` events with `by: "auto"`, items shown done in `.fl-mpanel`; `mission_done`. m5a from the final
  (`start: "final", kias: true`): debrief grade and points = the mission's result, `touchdown_zone` / `touchdown_sink` = the
  touchdown event, `approach_spd.measured` ∈ the pilot's airborne KIAS (same sample instants: `MISSION_EVERY` = 4 steps);
  «أعد» (`[data-db-again]`) on the same page (`window.__mark` kept, attempt + 1); aimed at the threshold (`aim_m: 0`):
  `touchdown_zone` fails with `td_short`, deducted `score.w_touchdown`, a `criterion_fail` event, the debrief row shows it; the
  log entries kept after a reload. m6 (`start: "takeoff", glide: true`): `failure_fired { fail: "engine", opens:
  "em_fail_after_to" }` at `game.mission.efato_agl_ft` ≤ AGL < +3 ft, the list open, the engine stopped 5 s later.
- 1280x800 with `atlas-fly-best`, `birjis-xp` and a corrupt `birjis-flight-log` seeded: the three old rows on `#logbook`, the
  corrupt-log note, `state.log === "corrupt"`; m0's grade into the summary; the three raw strings byte-identical after the write
  and after a reload.
- m0's «أعد»: the next attempt's defect = `defectOf(missions, 1, attempt)`.
- 844x390: upright (390x844) the rotate message over a mission, the flight stopped and the stage inert; turned again the
  mission goes on.
- visitor: no run of 24 characters or more of the paid game texts (`content/c172/cockpit-modes.json`, read at run time, never
  printed) in the page or in any same-origin file it loaded.
`open(o)` takes `init: [[key, value], ...]`, put into `localStorage` before the page's first script, once per tab.

### Measured mission-check numbers (SwiftShader)
m1: 10 items ticked by themselves, grade S 100. m5a good: A 100, touchdown 106.8 ft past the aim point (1126.8 ft past the
threshold), 1.7 ft/s, approach 64.5 kt. m5a aimed at the threshold: −878.8 ft, `td_short` −10, A 90. m6: fired at 500.3 ft AGL
(trigger 500), 407 RPM windmilling 5 s later. 81 checks, about 3 min.

### check.sh
`node tests/flight_full_test.js` after `flight_circuit_test.js`; `flight_mission_test.js` keeps its place.

### Not done
The full flight is the only mission flown end to end in the page; m2, m3, m4, m5b–d, m7 and m8 are started (briefing and first
phase) but not flown there (m4's circuit is the circuit test's and the full flight's law). The pilot does none of the emergency
list's items in m6 and is stopped 5 s after the failure. All numbers are SwiftShader in a headless Chromium, not a GPU or a phone.

## Phase 6, core review fixes (P6C-1 to P6C-3; ق185 and «إضافة» paragraphs under ق159 and ق174)

### The debrief holds the flight like the crash screen (P6C-1, ق174)
`main.js`: while `S.db` is set (a mission's debrief is open), `S.syncRotate` keeps the flight controls off
(`S.ctl.enable(!r && !S.crash && !S.db)`) and, turned back, focuses the debrief's heading (`dbFocus()`), not `[data-pause]`;
`setPaused(false)` resumes only when `!S.crash && !S.rotate && !S.db` (the P key and a gamepad's pause button go through it);
`walkClose()` enables the controls only when `!S.rotate && !S.crash && !S.db` (the debrief opened over an open walk-around).

### The coach is silent while the page hides it (P6C-2, ق185)
```js
hook.mission.coachShown(on?) → on   // default true; kept across mission.start (the page owns it)
a.update({ ...assistView(P, mission, snap, events), shown })   // sim/assist.js: shown false = no line
```
- `sim/assist.js` `update(view)`: with `view.shown === false` no line is returned (no hint, no warning), so nothing is counted
  (`mission.aid("hint")` runs only for a line returned); the waiting item's clock (`item_wait_s`) moves forward by the time
  hidden; the causes still due and the events' lines kept within `repeat_s` are said once the line shows again. Views
  without `shown` (Node tests, older callers) behave as before.
- `sim/hook.js` `drive()` passes its `coachOn` flag as `shown`.
- `main.js` `syncCoachShown()`: `hook.mission.coachShown(!walkOpen && !radioOpen)` on opening and closing the walk-around and
  the radio card, and once a frame in a mission (`missionFrame`). `flight.css` hides `.fl-mstack` under exactly these two cards.

### The item's first control drives its check (P6C-3, ق159)
`data/checklists.json` `before_start/bs_brakes.controls` = `["parking_brake", "pedals"]`. Invariant (tested in
`tests/sim/mission.test.mjs`): for every item whose `expect` reads a switch (`sw`, a trailing `*` as a prefix), `controls[0]`
has that switch's `state_key` (95 of the 108 automatic items); items reading only system outputs keep the control that makes
or shows them. `mission.current().control`, `assist.controlOf()`, the coach's `target` and the page's `ITEM_CTL` all use
`controls[0]`.

### Tests
- `tests/sim/mission.test.mjs` (+2): the first-control invariant and m1's `bs_brakes` → `parking_brake` (failed on the old
  data); the 35 s walk-around in m0 with the coach hidden: 0 lines, 0 aids, then the hint 20 s after it shows (failed on the
  old code: `item_waiting` while hidden).
- `tests/flight_mission_test.js` (+4): 1280x800 m0 35 s of sim time in the walk-around: aids 0, no coach line; the debrief
  through a resize to 500x800 and back, then P: controls hidden, focus in the debrief, sim time frozen; 844x390 the debrief
  through a turn upright and back: controls hidden, focus in the debrief; m0 boarded through `__flight.mission` with the
  walk-around still open: the walk-around closed, controls hidden. All four failed on the old build (81 ok, 4 failed).

## Phase 7, lane «phone»: the check pool, the slow badge's test, the phone's layout and the real texts (ق200–ق204)

### `check.sh` pool (ق200)
```
./check.sh                     every step in the order of the list, the first failure stops the run (as before)
CHECK_JOBS=3 ./check.sh        `first` steps alone and in order, then the `pool` steps up to 3 at once (longest first), then `last`
CHECK_ONLY=<regex> ...         a subset; never prints ALL CHECKS PASSED     CHECK_LIST=1   prints the steps     CHECK_LOGS=<dir>
step <first|pool|last> <seconds> '<command>'     one line per step: a new test is one line, `pool`, with its usual duration
```
- A step in the pool must listen on port 0 and write nothing under `dist/`, `build/` or the repository. `last` is for the tests
  that measure frame times (`flight_free_test`, `flight_perf_test`). The Node suite takes `BIRJIS_SIM_JOBS` (1 in the pool).
- `scripts/check-3d.mjs` replaces `content/c172/model-nodes.json` in one move (two other steps read it).

### The phone on its side (`flight.css`; ق201, supersedes ق163's strip and ق173's stack there)
- `.fl-stage[data-cam]` is in the markup from the start in flight (`cockpit`), and set by `camChanged()` after. Layout rules
  that depend on the view use it. `app.querySelector("[data-cam]")` still finds the camera button: it comes first in the page.
- `.fl-mstack`: from the seat one row at the foot of the stage past the levers; from outside a column at the top (a row while
  the coach speaks). `.fl-mt-it` two lines. `.fl-mt-p` («متوقف») hides while the chip has words. Taps go through the stack.
- `.fl-ctl-rudrow` in `@container fl-ctl (max-height:520px) and (min-width:400px)`: `--crs` = where the glareshield starts,
  `max(2*cg + clev, 50cqi - 32.5cqb)`; 400–479 px wide: under the pad; from outside at the foot. Narrower: the old full-width foot.
- `.fl-chip`: beside the mission's bar at most 36 % of the row, on two lines when long. In free flight (`.fl-stage > .fl-chip`)
  between the levers and the yoke pad (`--l`, `--p`); hidden while the walk-around or the radio card is open.
- `.fl-fbtns` is `display:contents` there: the way out and the icons flow in one wrap, two rows down to a 240 px column.
- Side column: `.fl-presets` one row while a card, a sheet or the settings is open in `.fl-dock`; the five mode tabs in two rows.

### Walk-around card (`walkaround.js`; ق202)
- `card.dataset.side` = `start | end`, the side away from the point (its anchor's share of the stage's width in the last frame).
- In `frame()` a point that is not the open one, with its anchor under the card or within `MIN_PX / 2` of it, is hidden until the
  card closes. `.fl-walk-acts` is sticky at the card's foot, after the status line in the DOM. `showWhy()` after an action scrolls the
  reason and the status line whole above it; `openCard()` starts at the card's top.
- A card that scrolls over the canvas keeps a ground of 98.5 % (`.fl-walk-card,.fl-radio,.fl-stage .fl-card`): with a wholly opaque
  one Chromium counts the full length of the scrolled content as covered and leaves the canvas undrawn below the card. Measured with
  the headless Chromium at 844x390, at a device pixel ratio of 1 and of 2: 100 % of the band under the card at 100 %, 0 % at 98.5 %.
  Only a picture of the whole page shows it: with `screenshot({ clip })` the browser draws the band.
- `samplerSVG` / `dipstickSVG` carry `direction="ltr"`: the `dir` attribute does nothing on an `<svg>`.

### Names, news and focus (ق203)
```js
windOf(P, mission) → kt | null            missionName(P, mission) → [ar HTML, en text, ar text]   // mission_view.js; "… 10 kt"
```
- Used wherever a mission's title stands alone: «التالي», the debrief's heading, «تُفتح بعد…», the logbook's titles.
- `radioOpen()` hushes the toast on show, as the walk-around already did; toasts while either card is open are fixed at the foot of the side
  column (upright: of the screen). `stby` events of one frame are netted: an even number is no news.
- Headings focused by script (`[tabindex="-1"]`) have no ring; controls keep theirs. A wind from the north is written 360° (only a direction of 0 was wrong before: 359.7 already rounded to 360).
- `moreWords(n)` (mission_view.js): the criteria a briefing does not list, counted as Arabic counts (one, two, 3–10, 11 and more).

### Radio card and settings (ق204)
- `radioShowSay()` after a press on a call: scrolls `.fl-radio` by as little as shows the phrase and its meaning above the sticky
  talk key. Tests that press inside the card scroll the element into view first (`pressSel` in `tests/flight_radio_test.js`).
- `openSettings()` closes the control's card first. Start cards: cockpit, missions, full flight, logbook, then free flight over the row.

### Tests
- `tests/flight_mission_test.js`: the block «a phone on its side, on final» (four sizes, tools shown and hidden), `cards()`,
  `noRing()`, the settings over an open card, the bar from outside.
- `tests/flight_walk_test.js`: for each point its marker in sight, none for a part behind the card, the answers in sight without a
  scroll, the dipstick's marks. `tests/flight_radio_test.js`: the phrase in sight, the news and the card.
- `tests/flight_free_test.js`: the slow badge on a held frame clock (ق200).

### Known limits
- In a zoomed view the levers, the strip and the bar still lie over the zoomed panel («أدوات» hides all but the bar).
- The site header's links are 33–42 px and the breadcrumb 21 px tall (`site/v2/base.css`, shared by the whole site).
- The real texts were looked at by eye and measured on a local server; those pictures stay out of the repository.

## Phase 7, lane air (ق190–ق194): every control operated in real flight

### tests/lib/ck_drive.cjs (shared by flight_cockpit_test.js and flight_controls_air_test.js)
`{ kindOf, springOnly, sw, st, closeAll, views, viewName, view, viewsOf, targets, findTarget, throughChooser, tap, tileOf }`: the
way a player finds a control (its camera's view, its own hit button, else the group's or the near sheet, then the chooser). A tap
on a view button is a tap outside: it closes an open sheet, so open the sheet after the view is chosen.
`tools/flight/controls_check.mjs` exports `scenarios(c, ctx, pages)`, `loadCtx()`, `maker(ctx)`, `mfdPages(make)`, `SETTLE`: the steps the
Node check judges, replayed as gestures by the flight test.

### tests/flight_controls_air_test.js
- `node tests/flight_controls_air_test.js [--write]`. Blocks: `main` (every row of 2017-2022, 1280x800, two pages at once), `live`
  (held yoke, rudder and toe brake while the frames run), `react` (the aircraft some seconds later), `new` (2023+), `phone` (844x390,
  touch), `lights` (night, from outside). `AIR_BLOCKS`, `AIR_IDS`, `AIR_CASES` run a part (the file is then neither checked nor
  written); `FLIGHT_SHOTS` = the picture folder.
- Every scenario starts from the same serialized flight (`cruise_3000`): `__sim.restore`, the gesture live, `__sim.pause` + `step` for the
  time the consequence needs, `CE.judge()` of `tools/flight/controls_expect.mjs`. After every step: not on the ground, not crashed; after
  every row: no console or page error.
- `docs/controls-air-check.json` = `{ about, controls: { id: { variants: [tag], ok, how, aircraft?: [text], why? } } }`. `variants` = the
  panel and screen it was operated on; `how` = the effect, without what depends on the moment (numbers, flaps still moving; the way it was reached is in the log); `aircraft` =
  the reactions of `react` and `lights`. The test without `--write` fails when the file is not what the run found, or a row is not ok.
- A press may take up to 10 s to reach the systems (`LATE`; the count it must reach stays exact). A button of a sheet is aimed at again,
  once, only when it moved and nothing happened. Both are told in `note:` lines at the end of the log; speed is flight_perf_test's matter.
- Every gesture proves that what it did reached the systems (ق217): `move` = the map pointer went the way the pad was held, `pad` = the yoke
  or the pedals are where the pad puts them on top of the rest (and let go), `foot` = that brake is 1 and the other 0, then 0. `release()`
  gives back why a control did not let go. A new kind of gesture needs its own proof: `runRow` asks for one visible effect per row only.
- `slide(pg, c, v)`: a slider is dragged by its thumb to one of its ends (mouse, or a finger on the phone page): half way the value must be half
  way. Every slider row has a last scenario «dragged to both ends»; its words are not put into the file (`drag: true`).
- `tools/flight/controls_table.mjs` reads it for «يشتغل بالطيران؟»; `buildTable().counts.flight`. `REACT_AR` gives each sentence of `aircraft` a
  kind (`aircraft`, `screen`, `lamp`, `load`, `fuel`, `none`) and the owner's words; only `aircraft` is told as the aircraft's own reaction. A new
  or changed sentence in `react()` stops the generator until it has its entry.
- A new operable control in `data/cockpit-controls.json` needs `--write` again (tests/sim/controls_table.test.mjs fails without its row).

### Page changes
- `controls.js` `S.ctl.hand(id, v)` → `true` when the flight controls took it. `id` = `"yoke"` (`[pitch, roll]`) or `"pedals"`
  (`[rudder, left brake, right brake]`), from the cockpit's own sheet; added to the trimmed rest without curve or inversion; zeros
  let go. `main.js` `openSheet` `set` goes through it first; on the cockpit screen (no `S.ctl`) the systems are set as before (ق191).
- `controls.js` `tick(dt, { …, flightDt })`: the auto-rudder's integrator takes `min(dt, flightDt)`, the time the flight takes in this
  frame (`min(dt, MAX_STEPS * STEP)`, 0 while paused); without `flightDt` it takes `dt` (ق191).
- `flight.css`: in landscape under 480 px high, the dock of a sheet with a `.fl-pad` spans `pre-start / panel-end`, the sheet is a size container
  and the pad is `min(260px, 100cqi, max(120px, 100cqb - 96px))` (ق192). The view buttons are under that sheet: close it first.
- `ui.js`: a `.fl-pad` is measured at the press, not on every move, so a sheet that moves under a held finger does not move the yoke,
  the pedals or the map joystick (ق192).
- `[data-slow]` (ق161) gets `data-kept` when it first shows in a flight: hidden after that, its row stays (`visibility:hidden`), so the sheet
  below does not jump each time it comes and goes (ق192). `hidden` still says whether it is shown.
- `hits.js`: a press ends where the pointer lifts, also off its button (`onUp(id, e)` gets the element that was pressed) (ق193).
- `flight.css`, `prefers-reduced-motion: reduce`: no transitions inside `.fl-app` (ق198). base.css gives every property a 0.01 ms one, and
  a transition shows the old value for one frame, so a sheet opened on a phone on its side jumped 100 px under the finger. Checked by the
  `phone` block (the sheet's top over its first five frames) and the `live` block (the slow badge leaves sight at once).
- `ck_drive.cjs` `view()` waits up to `BUSY` (30 s) for the camera; the condition is unchanged, speed is not judged there.

## Phase 7, lane missions (ق195–ق197)

### Rules changed in sim/ (ق196; no limit changed, only when a thing is judged)
- `brake_check` (catalogue phases `["before_taxi", "taxi"]`): counts from the first movement; `measured` = seconds from the first
  movement to the brakes.
- `before_taxi` of mission 1 ends `game.mission.after_start_max_s` after the after-start list's **last finished item** (or the phase's
  start), not after the phase's start. `S.prog` replaced the unused `ckWait` in the serialized state.
- `target.hdg_deg` of a leg is `null` inside `game.mission.checkpoint_nm` of the fix ahead or just passed; a judged run ends where the
  target is null. `nav_route`, `nav_alt` and `nav_eta` are judged as before.
- `go_around` after a straight-in start stays while the aircraft climbs at takeoff throttle; the approach begins again after that.

### site/v2/flight/mission_goal.js (public UI labels, pure, no DOM)
```js
goalOf({ def, P, ctx: { tpa_ft, cruise_ft }, phase, phases? }) → [arHTML, en] | null   // null: the phase's checklist says it all
lastPhase(def) → phase id
planHTML({ def, P, ctx }) → "<div><dt>…</dt><dd>…</dd></div>…"   // the briefing's rows: route, cruise altitude (mission 8), where it ends
```
`main.js` `missionPaint()`: the goal in the top bar while no checklist item waits, always in the panel (`p.fl-mp-prog[data-goal]`).
A new phase in `sim/mission.js` needs a line in `goalOf` (`mission_view.test.mjs` fails without one).

### Flying a mission in a test
```js
// Node, seconds: tests/lib/node_page.mjs
flyMission(id, plan, { seed, attempt, aids = "none", maxS, leave }) → { hook, events, S, state, end, page, C }
// the flights and the judge, shared by Node and the page
require("tests/lib/mission_plans.cjs") → [{ key, id, plan, grade, take: ["score.w_band", "score.w_chk_item*4"], fails: { criterion: rule }, bad }]
require("tests/lib/mission_judge.cjs").judge({ flight, def, events, S, end: { sw, mainV, annun }, P, world }) → { checks: [[ok, message]], nums }
```
- `page_pilot.cjs` plan options added (all off by default, older flights unchanged): `start` also `"ramp_running" | "downwind" |
  "hold_lineup"`; `afterStart: "careful"`; `careful`, `lineupStop`, `straight`, `xwind`, `emergency: "list"`, `trip`, `skipRunup`,
  `short: { vy_kt, tpa_ft, cruise_ft, glide_kt }`, `track` (`S.track` rows `[t, kias, msl_ft, agl_ft, hdg, x_m, z_m, onGround, flaps,
  rpm, gs_kt, trk]`, one per control tick).
- The judge finds every measured value again from `S.track` and the flight model's `touchdown` / `runway_excursion` events; it reads the
  score module's result only to compare.
- `tests/flight_missions_fly_test.js`: 17 flights, 1280x800. `FLY_ONLY=<keys>`, `FLIGHT_SHOTS=<dir>`, `SHOT_DSF=2`, `FLY_JSON=<file>`.
  `tests/sim/missions_flown.test.mjs`: m5d, m6, m7 in Node.

## Phase 7, robustness fixes (ق205–ق206; audit A16-1, A16-2, A16-3, A16-5)
- `site/v2/flight/logbook.js`: the default `storage` is `null` when reading `localStorage` throws (site storage blocked); `read()` is then
  empty and `record()` answers `{ ok: false, why: "storage" }` twice.
- `notSavedText(r)` → the Arabic sentence when neither place of `record()`'s answer `r` took the flight (with «تخزين المتصفح ممتلئ أو محجوب»
  only when a `why` is `storage`), else `""` (also for `null`: nothing to record).
- `main.js`, the start page's two messages, above the body of every sub-screen (`start`, `missions`, `brief`, `logbook`):
  `logMsg` (`p.fl-log-warn[role=alert]`, a free flight not saved) and `startMsg` (`.fl-nogl[role=alert]`). Both are cleared by `nav()` and when
  a 3D screen has opened. `leave()` takes the answer of `S.onLeave()`; «أعد» of a free flight also shows a toast.
- `noGL(why, to)`: `to` = what did not open or was lost: `{ fly }`, `{ mission, attempt, aids }` or `{}` (the cockpit); `[data-retry]` calls
  `enter({ ...to, push: true, gesture: true })`. A mission lost over its debrief passes no `attempt` (the next one). `openCockpit` pushes a history
  entry only when the address is not already its own.
- The scroll to `logMsg` waits two animation frames: after `history.back()` the browser puts the old scroll position back after `popstate`.
- `MISSION_ONLY=robust node tests/flight_mission_test.js` runs only this block (844x390; four pages).

## Phase 7, fixes B (ق207, ق208): the bundled data, the caveats of a row, the controls left out

### tools/pages/flight_data.mjs (build time)
```js
DROP   // { "data/<file>.json": { top: [keys], rows: [array, [keys]] | deep: RegExp } }: the source notes the flight page goes without
slim(rel, json) → the file as the page gets it (a new object)
flightData(root) → esbuild plugin; only imports from site/v2/flight/ are changed
```
- Dropped: `condition`, `source`, `sourceUrl` of the values; `src`, `confirmed`, `confirm_why`, `confirm_why_ar` of the controls (`fn_en` is read since the page has an English, i18n.js); `src`,
  `why`, `note`, `confirmed` and every `*_why`, `*_note`, `*_confirmed` of avionics.json; `about`, `frame`, `sources` at the top.
  `P.entry(id)` in the page therefore has `id`, `value`, `unit`, `verified` only.
- **To read a dropped field in the page or in sim/, take it off `DROP` first.** `tests/sim/bundle_data.test.mjs` fails otherwise. Data read in a
  Node test is the whole file, so such a read would look fine there and be `undefined` in the page.
- `tests/sim/lib/data_guard.mjs`: `guard(rel, json, onRead)` and, as a preload, the same guard under the whole Node suite (command in its head).
- esbuild has `charset: "utf8"`: Arabic in a bundle is Arabic, not `\uXXXX` (leak.cjs reads both).

### Rows of data/cockpit-controls.json
- `confirmed: false`: no document describes the main function → «أزرار تحتاج تأكيد» (28). `confirmed: true` with `confirm_why`: the main function is
  documented, a detail is not (61) → «تفصيل مفترض» under the name in the table.
- What no document describes is said on the card itself: `fn_ar` starts with «في هذه المحاكاة (الدليل لا يصفه): » (the whole function) or goes on with
  «وفي هذه المحاكاة (الدليل لا يذكره): » (a detail); `fn_en`: "In this simulation (the manual does not describe it): " / "(not in the manual): ".
  Never «مقترح». A control and its `twin` have the same `confirmed` and both or neither a `confirm_why` (`controls.test.mjs`).

### Cabin controls of the manual that are not among the 173 (ق208)
The courtesy / rear dome light push switch (overhead console, IM 7-54, 7-55; the console is not drawn), the two windshield defroster knobs
(IM 7-57, figure 7-8; no frost or fog is simulated) and the `CABIN PWR 12V` switch (switch panel, IM 7-70, 172S10103 and on). The last one is a
real pilot's switch: ق208 lists what adding it takes. Until then `outlet_12v` is powered whenever its breaker is in.

## Phase 7, review fixes of the controls and the mission screens (ق215; R-MP-1, R-MP-5, R-MP-6)
- `site/v2/flight/controls.js` `createInputModel().tick(dt, { onGround })`: while `onGround` and `dt > 0` the rudder's rest (`rudRest`, the
  trimmed flight's rudder of an air start) springs to exactly 0 with `input.spring_tau_s`. The player's part (strip, keys, stick, sheet) and
  the toe brakes are added as before; `dt` 0 (a paused page, where the test pilots write the pedals through `__sim.input`) moves nothing. So
  on a live page a rudder written on the ground by anything but the flight controls goes back to the middle; hold it with `hand("pedals", …)`.
  The yoke's rest is unchanged on the ground.
- `mission_view.js` `measuredHTML`: a criterion of kind `event` without a `limit` names its number itself: `excursion` and `taxi_excursion` the
  ground speed (unit of `limit.excursion_kt`), `tail_strike` the nose angle (°), `flap_overspeed` (unit of `spd.vfe_10`), `over_g` (unit of
  `load.pos_flaps_up`); any other shows «—». A new event criterion needs its own words there (`mission_view.test.mjs` fails without them).
- `PHASE_AR.downwind` / `.base` = the glossary's `downwind_leg` / `base_leg` (`content/glossary.d/P063.json`), checked by the same test.

## Phase 7, mission fixes (ق216; review R-MP-2, R-MP-3, R-MP-4)
- `sim/mission.js` `trafficOf(world, def)` → `"L" | "R" | null`: the side of the mission's circuit (the `traffic` field of its arrival runway's
  end, else its departure's). `goalOf` / `planHTML` take it as `ctx.traffic` (`main.js` `ctxOf`); without it no side is said.
- Legs passed over (`S.missed`): from `climb` / `crosswind` / `downwind` onto the arrival runway's final (the approach's gate, only circuit legs
  between) → `approach`; from any airborne phase before the landing, a touchdown and then under `game.mission.slow_kt` for the gate's dwell →
  `rollout` (then `done`, or `taxi_in`). `phase_change` jumps straight there. A touchdown (and a `runway_excursion`) heard outside the landing phases is
  kept and given to the scorer at the rollout, unless it was on another runway than the arrival's.
- `sim/score.js` `miss(names)`: scorer phases or criterion ids passed over; at the result their criteria with nothing judged are
  `{ pass: false, rule_id: "leg_missed", measured: null }`, their own weight, a coach note when a row is unverified. The mission calls it once, at `done`.
  Words: `LEG_MISSED_AR` in `mission_goal.js`, put into `mission_view.js` `RULE_AR` by `main.js`.
- The trip's checkpoint: inside `game.mission.checkpoint_nm` as before; farther off the next leg starts where both legs are equally far (`corner(i)`: the distances past
  the fix along both legs add up to 0), the time taken at the closest approach. `target.hdg_deg` is `null` at the corner: within the ring's length of abeam on
  both legs, or beside both legs inside the turn. `nav_eta` is `not_judged` when the cruise began past the fix.
- A band criterion with `capture` is captured anew after a stretch without a target (only `nav_hdg` has one).
- `mission_view.test.mjs` holds every goal line word for word: a changed word in `mission_goal.js` changes there too. The legs' names in it come from `PHASE_AR` /
  `PHASE_EN`, so the goal lines must use those.

### After the last review (ق218)
- m8: the heading's pause at a checkpoint ends `game.mission.checkpoint_nm` from the place where the leg changed (`S.pass`), and never begins
  farther than `acs.nav_route_nm` from the checkpoint. Then `score.capture_s` as at any new target.
- m8: the time at a checkpoint passed outside its ring is the last time it came abeam of the first leg (`S.cp.ab`), not the closest approach.
- A takeoff given up in the air (phase `climb`, the heading never more than `game.mission.leg_align_deg` off the departure runway's, down and
  slow on that runway, same heading) goes back to the phase `takeoff`; its touchdown is not kept. `S.away` marks a turn away: then it is a landing.

## The real cockpit, lane R4: the aircraft from the seat, the compass on the glareshield
### `nose3d.js` (drawn with the cockpit, in its frame)
- The shapes, stripes and colours come from `site/v2/viewer/model.js` through `node tools/flight/mk_nose.mjs` → `nose_data.js` (packed; `--check` says
  when the model changed since). Nothing of the model is built or loaded in the flight page. Only what the seat can see is in it, for the head at
  `ck.eye` and leaning; the left and right halves share one copy where they mirror.
- `createNose({ P, quality, reducedMotion, time })` → `{ group, update({ dt, kin, out, servo }), setTime, setQuality, stats, dispose }`. `update` returns
  true when the picture changed; `main.js` adds that to the reasons to draw a frame, so a held view sleeps while nothing moves (engine stopped, or
  reduced motion). Two draw calls: one lit mesh, whose flaps and ailerons turn in the vertex shader with `surfaceAngles()` (world_ext.js, the same
  angles as the outside view), and the propeller's blur (hidden at 0 RPM). The light is `TIMES` of world.js, turned with the aircraft's attitude.
- The propeller (`nose_prop.js`): `propLook(rpm)` says how much of the blade itself and how much of its smear is drawn. The smear is what an eye keeps
  of a turning blade over `MEMORY` seconds: a fan at low RPM, an even faint haze at idle and above, so nothing beats against the frame rate. The
  angle is the integral of the RPM. Two soft shades go slowly round on the haze (`SHADE`), faster with the RPM, so the disc is seen to turn; they move only
  with pictures drawn for another reason, so a held view still sleeps. Reduced motion: no fan and no shades, only the haze; the standing blade at 0 RPM is the same.
- `tests/sim/nose3d.test.mjs`: sizes against the values, the horizon and the runway over the cowling from `ck.eye`, triangles, the propeller's looks,
  the sleep.

### `glaretop.js` and `compass3d.js`
- `glareTop(P, cabin, size)` → `{ compass, aoa }`, each `{ x, y, z, w, h, d, low, base }`. Along the aircraft the compass is at its arm in the equipment
  list (`compass.arm_in`), put into the cockpit frame with the nose wheel's arm and place; its foot is on `glareSurface()` whatever that file says.
  The angle of attack indicator stands left of it at the same distance.
- `layout.js` `frame()` returns these places for `magnetic_compass` and `aoa` (region `glare`); `corners()` gives the 8 corners of such a housing. So
  the hit button, the highlight, `rig.focus` and the preset `panel` follow by themselves; `L.onGlare` is the same object. Where the preset
  `panel` must be split (camera.js `partsOf`), the first cut is between what stands on the glareshield and the panel's face. Nothing of them is painted
  on the panel any more: its top middle is free.
- The compass's canvas is `COMPASS_ATLAS` (glaretop.js): the card unrolled, `half` degrees each way of the heading, and under it the deviation card's
  paper. `compassFace()` rolls the first round a drum behind the window. It is lit like the cabin and by its own lamp (`compass-light`, the standby
  instruments' dimmer), not like a screen. The deviation card's readings are left empty: they are written for one airframe after a compass swing.
- `place.js` `standOf(f, onGlare)`, `besideStand(strip, box)`: the words over the scene keep off the compass where the strip beside it is wide enough.
- `tests/sim/glaretop.test.mjs`: place, sizes, sight lines, pick box, near view, lamp, drum, words.

## The hand on the 3D controls, and what drives the drawn parts (cockpit-real, lane R2)
- `site/v2/flight/drag3d.js`: `grabKind(c)` says which rows a drag moves (`wheel`, `pedals`, `pull`, `latch`, `lever`, `rim`, `knob`; null = a tap only:
  the ignition key, the fuel selector, the switches, the keys, the breakers). `mover(kind, c, G, v)` and `knobTurn(G)` turn pixels into a value (pure, Node:
  `tests/sim/drag3d.test.mjs`); `G = cockpit.grip(id, camera, w, h, x, y)` is where the part's travel lies on the screen now.
- The wheel: down = pull, up = push, sideways = roll, as the touch pad's, and it springs back with `input.spring_tau_s`. A pedal pushed up on the screen goes
  forward; its upper 40 % is its toe brake when the whole pedal is in sight and at least 64 px high. The trim wheel's near side goes with the finger (up = forward =
  nose down). Knobs: 12 px a click up or down, or round the knob after a third of a turn. A handle with two places changes over at half its way.
- `createHits(..., { onGrab(ids, ev) → bool })` replaces `onDrag`: asked at the press; true = this press belongs to a control, so the head look does not start.
  The scene itself asks the same for a control without a button (`S.grab.down(null, e)`). A press that moves 10 px or less is a tap, as before.
- Where the values go: the wheel and the pedals through `S.ctl.hand` (as the touch controls, so the keyboard, the pads and the hand never fight), the levers through
  `sys.set`, a knob's clicks through `input("turn")`. Limits, detents, the checklist and the logbook see them as they see the page's own controls.
- Let go by a lifted finger, `pointercancel`, a lost window, a hidden page, a new place or a new panel. Not in the quiz, nor under a panel or the crash card.
- `cockpit.update(sw, out, { servo })`: the drawn wheel stands at the pilot's hand plus the autopilot's servos (`loop.servo`), within ±1. `parts3d.js` draws the parts,
  `yokegeo.js` has the wheel's outline (rows `ck.yoke_*`) for the drawing, the pick boxes and the keys on its grips. `tests/sim/moving_parts.test.mjs` drives the
  six moving controls from `sys.set` to the drawn part's place, and checks that the pick boxes cover what is drawn.
- `__flight.spot(id, role, point, copy)` → the page place of a point of a drawn part and what a press there is on; `__flight.hand()` → the controls held now.
