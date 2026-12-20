# Cessna 172 live cockpit: plan for phases 4, 5 and 6 (flight model, world, missions)

Read-only design; nothing was run. Branch `cessna-flight`. «V» = `verified:true` in `data/c172s-training-values.json`, «game»
= `source:"قيمة لعبة"`. IM = 172S NAV III Information Manual (the file's first source). Decision numbers: B5 holds ق50–ق60
and B6 ق61–ق73, so Phase 4 starts at ق74 (check the file first). The binding module APIs are in `docs/flight-contract.md`,
section «Phase 4: flight model»; where this plan and the contract differ, the contract wins.

## 1. What already exists, and what it needs from a flight model

**Frame loop (`site/v2/flight/main.js` `frame`)**: `while (acc >= STEP && n < 8) sys.step(STEP, ENV)` with `STEP = 1/120`,
`MAX_FRAME 0.25`. Then `sys.drainEvents()` → toasts, `modes.tick`, `rig.update`, `displays.tick(now, view())`,
`cockpit.update(sys.sw, sys.out)`, render. `ENV` is a constant parked object (`tas_ms 0`, ISA `rho`/`oat_c` at the field's
pressure altitude, `onGround true`, `alt_ft` = pressure altitude, `hdg_deg` = `PARK.hdg`, `x_m/z_m` = parking spot). `view()` builds
`air` from `ENV` (IAS through `modes.js indicatedAirspeed`, altitude through `indicatedAlt(pa, baro)`), with `slip 0,
turn_dps 0, aoa 0`. `window.__flight.env` returns a copy of `ENV`. The contract promises `window.__sim = {pause, step, setState, seed}`.

**`sim/systems.js` `step(dt, env)`**: stores `env` once per call (constant over its internal 1/120 substeps), then
`av.step(dt, avEnv(), avPwr())`. It reads from env:
- engine/systems: `tas_ms` (prop torque and thrust, `sim/engine.js`), `rho`, `oat_c` (engine, cabin), `onGround` (GI 275 battery,
  transponder GND/ALT), `ap_elev` (PITCH TRIM annunciation timer).
- avionics/AFCS (`avEnv`, a missing value = parked default): `t, x_m, z_m, alt_ft, palt_ft, ias_kt, tas_kt, gs_kt, vs_fpm,
  hdg_deg, trk_deg, pitch_deg, roll_deg, onGround, oat_c, wind_dir, wind_kt, g_load, traffic, ap_elev, ap_ail, ahrsValid,
  adcValid, interrogated, radioMessages, messages`. `alt_ft` is the pressure altitude today (keep that meaning).
- `sys.out` that the flight model reads each step: `flaps_deg` (the motor's real angle), `trim` (`ctl.trim` −1..1, moved by the
  wheel and by MET), `eng.{rpm, running, power_hp}`, `fuel.{l_gal, r_gal}` (mass, CG), `fail.*`, `alt_static`, `ap` (= AFCS out).
  `sys.sw`: `ctl.yoke [pitch, roll]` (−1..1), `ctl.pedals [rudder, brake_left, brake_right]`, `ctl.park` OFF/SET (default SET),
  `eng.throttle`, `eng.mixture`. **Missing today**: `sys.out.eng.thrust_n` / prop torque (engine state has `thrust_n`, engine
  exports `propTorque`), an autotrim input, ELT AUTO trigger.
- `sys.air_start` (game) = [3000 ft, 100 KTAS, 2300 RPM]: the "air" start sets throttle/lean; the FDM must start trimmed there.

**`sim/engine.js`** already has the fixed-pitch prop: `propThrust(rpm, tas, rho)`, `propTorque`, `propEfficiency`, Cp/Ct
quadratics in J (`eng.prop_cp`, `eng.prop_ct`, game). RPM uses Cp only, so **retuning Ct changes thrust without touching any
RPM/engine test** (engine test only bounds eta in (0.5, 0.9) and T·V = eta·P).

**`sim/afcs.js`** (mode logic, FD): needs `pitch_deg, roll_deg, hdg_deg, trk_deg, vs_fpm, alt_ft, ias_kt, tas_kt, gs_kt,
onGround, ahrsValid, adcValid, ap_elev, ap_ail` (servo effort −1..1, + = nose up / right wing down; drives ELE/AIL mistrim
alerts after `afcs.mistrim_frac` for `afcs.mistrim_s`). Gives `out.ap.{on, cws, trim_interrupt, trim_cmd, cmd_pitch_deg,
cmd_roll_deg}` (commands rate-limited by `afcs.cmd_rate_dps`, pitch within `afcs.pitch_limits_deg`, bank `afcs.bank_max_deg`).
The servo law is ours to write (`sim/autopilot.js`, contract).

**Displays (`view` snapshot)**: `air.{ias_kt, tas_kt, gs_kt, alt_ft, vs_fpm, pitch_deg, roll_deg, hdg_deg, trk_deg, slip
(trapezoid offset units, ±1.5 drawn), turn_dps, aoa (0..1: green 0.1/0.3/0.5, amber 0.7, red 0.88), oat_c}`,
`sb.{ias_kt, alt_ft, pitch_deg, roll_deg, aiFlag}` (standby: same pitot/static, vacuum AI), `map.{x_m, z_m, hdg_deg}`.

**World**: `data/world.json` (fictional): 3 airports (XSDR 600 ft, RWY 09/27 5000×75 ft, ILS 27 3°/TCH 50 ft; XNKL; XJBL),
taxiways, hold-short, parking, terrain (`base_ft` + cosine hills; `sim/nav.js terrainAt(x,z)` is THE implementation), bounds.
Frame: x east, z south, heading clockwise from north, metres; magvar 0.

**Old app (reference only, r128, not imported)**: `src/js/161-p8p.js` is a point mass with a fly-by-wire attitude law (pitch
stick = g demand, roll = rate demand): not a training model. Worth keeping as *method precedent* (ours): `161b` derived CLmax
from the IM stall KCAS, CD0/k from best glide, Helmbold lift slope; `tests/fly_phys_test.js` tolerances (stall ±3 kt, glide
speed ±2 kt and ratio ±10 %, Vy ROC ±10 %, cruise ±10 %, ground roll ±15 %). `186m/n/o` are the r128 scene, GA panel, seat view.

## 2. Flight model design

### 2.1 Modules (all pure: no DOM/three/JSON import/Math.random/Date.now; `serialize()/restore()` plain JSON)
| file | job |
|---|---|
| `sim/vec.js` | tiny vector/quaternion helpers (no three.js in sim/) |
| `sim/atmosphere.js` | ISA troposphere (to 11 km; ceiling is 14 000 ft), QNH and ISA deviation; `air(h_m, wx)` → `{p, T, rho, a, sigma, palt_ft, dalt_ft, oat_c}`; `pressureAlt`, `indicatedAlt(palt, baro)`. Replaces `systems.js isa()`, `modes.js isaTempC/isaSigma`, `main.js pressureAlt/indicatedAlt` (kept as re-exports). Constants = physics (US Std Atmosphere 1976 / ICAO), stay in code |
| `sim/ground.js` | `createGround(world, nav)` → `groundAt(x, z)` = `{h_m, n:[..], surf:"paved"|"grass"}`: height from `nav.terrainAt` (one implementation), normal by central difference, paved = runway/taxiway/ramp polygons of world.json |
| `sim/airframe.js` | geometry, panels, contact points, mass/CG/inertia from P + loading (`{front_lb:[l,r], rear_lb, bag_lb:[a,b]}` + fuel from systems) |
| `sim/aero.js` | `aeroLoads(st, ctl, air, af)` → body force/moment (strip panels below) |
| `sim/gear.js` | wheels + hard points: forces, steering, brakes, park/chocks anchors, touchdown/crash detection |
| `sim/wind.js` | mean wind + boundary-layer profile + seeded turbulence (Dryden form) + discrete gusts |
| `sim/fdm.js` | 6-DOF rigid body, RK4, events, `env()` builder |
| `sim/trim.js` | Newton trim solver (steady level/climb/glide/turn), used by tests, hook, mission starts |
| `sim/airdata.js` | pitot/static → ADC and standby IAS/alt/VS (lag), alt static, blocked pitot/static, slip, AoA, OAT (moves `indicatedAirspeed` from modes.js) |
| `sim/autopilot.js` | GFC 700 servo law: AFCS commands → elevator/aileron servo + autotrim; `ap_elev/ap_ail` |
| `sim/loop.js` | the fixed step order, pause, whole-sim serialize |
| `sim/hook.js` | `createSimHook(loop)` = the `window.__sim` API, also used by Node tests |

### 2.2 Frames, units, state
- SI inside (m, kg, s, N, rad). Body axes **FRD** (x forward, y right, z down; p roll-right, q nose-up, r nose-right) so textbook
  sign conventions hold. Attitude quaternion body→NED. World (contract) ↔ NED: `x_w = E`, `y_w = −D` (height MSL), `z_w = −N`.
  Euler ZYX gives heading (clockwise from north), pitch, roll. Data-file frame (X aft of spinner, H above ground standing, Y off
  centreline) → body: `x_b = X_cg − X`, `y_b = ±Y`, `z_b = H_cg − H`.
- Position kept in world doubles (bounds ±100 km: fine); the renderer subtracts a floating origin (contract: "the world moves").
- State: `t, pos[3], q[4], vb[3]` (inertial velocity in body), `wb[3]`, gear `{comp, anchor}` per contact, `wind` filter states +
  RNG state, `crashed`, `chocks`. Engine/fuel state stays in systems.

### 2.3 Integration
Fixed **h = 1/120 s, classic RK4** on (pos, q, vb, wb), forces re-evaluated at each stage (gear included), inputs held over the
step, quaternion renormalised each step. Gear springs (~1e5 N/m on ~500 kg effective) give ωh ≈ 0.12: stable; friction uses a
velocity ramp, not a hard switch. Below 1 m/s airspeed the aero forces blend to the flat-plate model (no NaN α/β at rest).

**Loop order per 1/120 step (`sim/loop.js`)**: controls (`sys.sw` + assists) → `autopilot.step` (reads last `sys.out.ap`) →
`fdm.step(h, ctl, eng)` with `eng = sys.out.eng` (thrust/torque from the previous step: 8 ms lag, accepted) → `env = fdm.env()`
+ `airdata` → `sys.step(h, env)` (runs engine, flaps motor, avionics/AFCS). `main.js` keeps its accumulator and calls
`loop.step(STEP)` instead of `sys.step(STEP, ENV)`.

### 2.4 Aerodynamics: strip/panel component build-up (textbook method, every coefficient ours)
Surfaces as panels, each with position r (from CG), span axis, normal, area, chord: wing = 2 × inboard (flap span `flap.span_y`)
+ 2 × outboard (aileron span `aileron.span_y`), dihedral `wing.dihedral_deg`, incidence root→tip `wing.incidence_*` (washout:
root stalls first); horizontal tail (left/right, area from `htail.*`, `tail.h_span`, `elevator.chord`); fin+rudder (`fin.*`,
`rudder.*`, `dorsal.top_line`); fuselage body term (side/plan profiles). Per panel: local air velocity `−(v_b − w_b + ω × r)`
(+ downwash at the tail ε = ε0 + dε/dα·α, sidewash at the fin, propwash), local α, dynamic pressure, then lift ⟂ and drag ∥.
Damping (Clp, Cmq, Cnr), dihedral effect (Clβ), weathercock (Cnβ), adverse yaw and roll-off at the stall come out of the geometry.
- Section lift: finite-wing slope by Helmbold `CLα = 2πA/(2+√(A²+4))` (A = b²/S = 7.48 from `wing.span`/`wing.area`), zero-lift
  angle from thin-airfoil theory on `wing.camber_ratio`/`camber_position` (2412 → ≈ −2.1°, derived in code), rounded top to
  `cl_max` (per flap state), post-stall drop then **Viterna–Corrigan flat plate** (NASA CP-2230: CDmax = 1.11 + 0.018 A;
  CL = CDmax sinα cosα, CD = CDmax sin²α) blended by α, valid ±180°. No stall hysteresis.
- Control surfaces: Δα = τ·δ, τ from thin-airfoil flap effectiveness on the chord ratio (elevator, aileron, rudder, flap; derived);
  flaps also shift `cl_max` and add ΔCD and ΔCm (calibrated). Elevator δ = trim offset (ctl.trim → stick-free elevator angle)
  + yoke·travel + AP servo; travel limits per surface.
- Drag: body CD0 (fuselage, gear, struts; calibrated), section profile drag, induced drag per panel `CL²/(π e A)` with `e`
  calibrated; ground effect on induced drag by McCormick's `φ = (16h/b)²/(1+(16h/b)²)`, h = wing height above ground (high wing:
  h/b ≈ 0.18 at touchdown), checked against the PHAK ch.5 table (1 span 1.4 %, ¼ span 23.5 %, 1/10 span 47.6 %; verify text).
- Propeller: thrust along +x at `prop.plane_x`/`prop.hub_h` from `sys.out.eng.thrust_n`; torque reaction `−Q_prop` about x;
  gyroscopic `−ω × (I_p Ω x̂)` (`eng.inertia_kgm2`); **P-factor** yaw ∝ T·α (game k); **slipstream** by momentum theory
  `v_s = √(V² + 2T/(ρA_d))` over a game fraction of tail/fin area (rudder/elevator authority at taxi and low speed) plus a swirl
  sidewash on the fin (game k): the left-turning tendencies need right rudder on the takeoff roll.
- Stall warning: the horn (pneumatic, works unpowered, IM 7-62) = left-wing leading-edge local α above `stall horn α` (calibrated).

### 2.5 Mass, CG, inertia
Mass = `weight.empty_standard` + occupants + baggage + fuel (`sys.out.fuel` × lb/gal). CG arm = Σ(w·arm)/Σw in inches aft of the
datum (`cg.datum_x`), checked against the CG envelope (IM 2-7). Inertia: our **lumped-mass estimate** (engine at
`engine.center_x`, fuel in the tanks at their span station, occupants at seats, wing/tail/fuselage structure spread over their
geometry; component weights game, summing to the empty weight), cross-checked in a test against the radius-of-gyration method of
the textbooks (±30 %). Updated every step (fuel burn moves CG/mass).

### 2.6 Landing gear and ground
- Contacts: nose wheel (`gear.nose_x`), mains (`gear.nose_x + gear.wheelbase`, ±`gear.track`/2), tyres `tire.*`; hard points:
  prop tip circle bottom (`prop.diameter`, `prop.ground_clearance` V), tail tie-down, wingtips, belly line, cowl.
- Strut: spring-damper along body z, stroke limit then a stiff bottom-out; nose oleo extension `gear.nose_strut_showing` (V).
- Tyre: rolling resistance μr·N (paved/grass), braking up to μb·N on mains from `pedals[1..2]` (0..1), park SET = both brakes at
  full; lateral force `−min(Cα·slip angle, μN)` with a low-speed velocity ramp. **Stiction anchors**: when a wheel stops with brakes
  (or chocks), a spring to its stop point capped at μN holds it (no creep, no jitter); released when the cap is exceeded.
- Steering: nose wheel = `pedals[0] · gear.steer_pedal_deg` (10°, V) while the nose strut is compressed (disengaged when extended);
  a bungee cap on the nose tyre's side force lets differential braking swing it to `gear.steer_brake_max_deg` (30°, V).
- `onGround` = any wheel loaded (systems, avionics); `wow` per wheel in state.
- **Chocks**: the cockpit screen runs the FDM with `chocks: true` (cannot move whatever the controls), so "every control works"
  there without rolling away; the flight screen starts chocked and the preflight removes them.

### 2.7 Atmosphere, wind, turbulence (deterministic)
ISA + mission weather (QNH, ISA deviation or field OAT). Mean wind (dir from, kt at the WMO 10 m reference) with a 1/7 power-law
profile below `wind.bl_top_ft` (game). Turbulence: Dryden-form first-order filters on white noise from `createRng(seed)`
(MIL-F-8785C low-altitude scales and σ_w = k·W20; public US spec, numbers in rows, verify), plus discrete 1−cos gusts from the
mission. Gust/turbulence RNG state is serialized. Same seed + same inputs = bit-identical state in Node.

### 2.8 Limits and crash detection (events drained by the loop, read by missions/score/audio)
`liftoff`, `touchdown {sink_fps, kias, pitch, roll, x_from_thr, cl_dev_m}`, `stall_horn on/off`, `stall`, `overspeed` (KIAS >
`spd.vne`), `flap_overspeed` (> `spd.vfe_10`/`spd.vfe_full` by flap), `over_g` (`load.pos/neg_*` by flap state, V), `hard_landing`
(sink > limit), `runway_excursion` (off paved at > 5 kt), `tail_strike`, crash kinds `prop_strike, wingtip, belly, gear_collapse,
nose_over, terrain, structural` (> 1.5 × limit load). A crash freezes the FDM (`crashed`), fails the engine (prop strike) and fires
the ELT in AUTO (systems change, step F9). `world.bounds`: warn, never crash.

### 2.9 The numbers (✓ = exists, id; + = add; all new rows one per line, Arabic `condition`)
| need | status |
|---|---|
| wing area, span | ✓ `wing.area` 174 ft² V, `wing.span` V |
| wing planform, dihedral, incidence, airfoil camber/thickness | ✓ `wing.chord_*`, `taper_start_y`, `tip_station_y`, `le_taper_back`, `chord_line_h`, `dihedral_deg`, `incidence_*`, `camber_*`, `thickness_ratio` (estimates/drawing) |
| flap/aileron spans and chords; tail, fin, rudder, elevator, trim tab geometry | ✓ `flap.*`, `aileron.*`, `htail.*`, `tail.h_span` V, `elevator.chord`, `fin.*`, `rudder.*`, `dorsal.top_line`, `trim_tab.*`, `fuselage.*_profile` |
| gear geometry, tyres, prop clearance, nose strut | ✓ `gear.wheelbase` V, `gear.track`, `gear.nose_x`, `gear.main_leg_top`, `tire.*`, `prop.ground_clearance` V, `gear.nose_strut_showing` V |
| CG datum position | ✓ `cg.datum_x` (drawing) |
| weights | ✓ `weight.max_takeoff` V, `weight.empty_standard` V, `weight.max_ramp` V |
| flap angles, motor rate | ✓ `flaps.positions` V, `sys.flaps_rate_dps` game |
| stall, warning, recovery | ✓ `stall.vs_kcas_flaps0/10/30` V, `stall.table_fwd_cg` V, `stall.warning_margin` V, `stall.alt_loss_max` V |
| V-speeds, limits | ✓ `spd.vne/vfe_10/vfe_full/va_*/vy_sl/vy_10000/vx_sl/vx_10000/best_glide/rotate/short_liftoff/short_50ft/short_approach/max_sl` V, `load.*` V |
| performance tables | ✓ `perf.max_roc_table`, `perf.time_to_climb`, `perf.cruise_table`, `perf.short_to_sl`, `perf.short_ldg_sl`, `perf.roc_sl`, `perf.ceiling` (V); `glide.nm_per_1000ft` (chart reading, not V) |
| steering, crosswind | ✓ `gear.steer_pedal_deg` V, `gear.steer_brake_max_deg` V, `wind.max_demo_xwind` V |
| prop thrust/torque/inertia | ✓ `eng.prop_ct/cp`, `eng.inertia_kgm2` (game; Ct retuned by calibration) |
| CG envelope | + `cg.fwd_2550_in` 41, `cg.fwd_1950_in` 35, `cg.aft_in` 47.3: IM p.2-7 (mirror `content/facts.d/flight.json` `cg.range_*`; V after reading) |
| station arms (front, rear, fuel, baggage A/B), fuel lb/gal | + IM Section 6 loading arrangements and sample loading (verify); lb/gal also FAA-H-8083-1B |
| empty-weight CG arm | + game (inside the envelope) unless the IM sample gives one |
| control travels (elevator up/down, aileron up/down, rudder L/R, trim tab) | + FAA TCDS 3A12, 172S column (verify); the `anim.*` rows stay animation-only |
| component weights for inertia; engine dry weight | + game; engine dry weight candidate FAA TCDS E-286 (IO-360) (verify) |
| CG height standing | + game (from the model's geometry) |
| aero: section clmax per flap, flap Δcl/Δcd/Δcm, body CD0, Oswald e, stall rounding/drop, tail η, ε0, sidewash, fuselage Cmα/Cnβ terms | + `fdm.*` game; calibrated (§3) or derived in code from geometry (τ, dε/dα = 2CLα/πA, Viterna CDmax) |
| P-factor k, swirl k, slipstream tail fraction | + `fdm.*` game |
| trim → elevator equivalent range | + `fdm.trim_elev_deg` [nose-up, nose-down] game, calibrated to trim range (§3 test 16) |
| strut k, c, stroke; tyre Cα; nose bungee cap | + `gear.*` game |
| rolling μ paved/grass, braking μ | + `gear.mu_roll` [0.02 paved, grass] textbook typical (Raymer/Anderson; verified false); `gear.mu_brake` calibrated to `perf.short_ldg_sl` |
| hard-landing sink limit | + `limit.sink_fps` = 4.4·(W/S)^¼ = 8.6 ft/s, 14 CFR 23.473(d) before Amdt 23-64 (verify); `limit.sink_crash_fps` game |
| ultimate factor | + `limit.ultimate_factor` 1.5, 14 CFR 23.303 (verify) |
| ground effect check | + `ge.reduction_table` [[1,1.4],[0.25,23.5],[0.1,47.6]] %, PHAK ch.5 (verify) |
| standard-rate turn | ✓ fact `phak.standard_rate` (content/facts, verified): mirror as `turn.standard_rate_dps` |
| stall horn α margin | + `fdm.horn_alpha_deg` calibrated to `stall.warning_margin` |
| wind profile, turbulence | + `wind.ref_h_m` 10 (WMO-No. 8), `wind.profile_exp` 1/7 game, `turb.*` (MIL-F-8785C, verify), `gust.*` game |
| autopilot servo | + `apsv.pitch_gains`, `apsv.roll_gains`, `apsv.rate_dps`, `apsv.authority`, `apsv.autotrim_rate` game |
| ELT g-switch | + `elt.g_switch` game (unless a TSO text is read) |
`tests/sim/params.test.mjs` "game rows" prefix list grows by `fdm.`, `apsv.`, `gust.` (all game) in the same commit.

## 3. Calibration and tests (Node, deterministic, `node --test tests/sim/`)
`tools/flight/fdm_calibrate.mjs` (Node, deterministic): solves the free `fdm.*`/`eng.prop_ct`/`gear.mu_brake` values in order and
`--write`s only the `value` of existing rows (never adds rows); `--check` exits 1 when the file's values would change by more than
the rounding. Order: (1) `cl_max` per flap from the stall KCAS; (2) body CD0 and e from best-glide speed and ratio (engine
windmilling as engine.js gives it); (3) Ct (3 coefficients) from takeoff roll (J 0–0.35), Vy climb (J ≈ 0.5), cruise (J ≈ 0.75),
keeping 0.5 < eta < 0.9; (4) μ_brake from the landing roll; (5) horn α; (6) trim range. Residuals of all other targets = tests.
A scripted test pilot `tests/sim/lib/pilot.mjs` (PID: pitch→speed, bank→heading, rudder→ball/centreline, flare law) flies the
dynamic ones; steady points use `sim/trim.js` (fast). Budget: the whole calibration file < 30 s.

| # | target (source id) | method | tolerance |
|---|---|---|---|
| 1 | stall KCAS flaps 0/10/30 = 53/51/48 (`stall.vs_kcas_*`) | 2550 lb, fwd CG, idle, 1 kt/s deceleration, wings level | ±1.5 kt |
| 2 | stall at 30/45/60° bank (`stall.table_fwd_cg`) | level turn deceleration | ±2 kt |
| 3 | horn 5–10 kt above stall (`stall.warning_margin`) | same runs | inside band |
| 4 | stall recovery loss ≤ 230 ft (`stall.alt_loss_max`) | pilot recovers at the break | ≤ 230 ft |
| 5 | Vy ROC at SL ISA 730 fpm (`perf.time_to_climb` sea-level row; `perf.max_roc_table` interpolated to 15 °C gives 729; corrected in F10, ق104: the earlier [730, 802] was a misreading) | trimmed climb, full throttle, 74 KIAS | ±3 % |
| 6 | best-rate speed = 74 / 72 KIAS at SL / 10 000 ft (`spd.vy_*`); best angle 62/67 (`spd.vx_*`) | 1 kt sweep | ±4 kt / ±5 kt |
| 7 | all `perf.max_roc_table` cells (temperatures via ISA deviation) | trim | each ±12 %, mean ≤ 7 % |
| 8 | time/fuel to 4000/8000 ft (`perf.time_to_climb`) | integrate ROC/fuel flow | ±15 % / ±20 % |
| 9 | ROC 100 fpm at `perf.ceiling` (service-ceiling definition, PHAK) | trim | ±1000 ft |
| 10 | best glide 68 KIAS (`spd.best_glide`), ratio 1.5 NM/1000 ft (`glide.nm_per_1000ft`, not V) | engine off, sweep | ±3 kt; ±10 % |
| 11 | every `perf.cruise_table` row: KTAS at its RPM, recommended lean | trim level, throttle for RPM | ±3 kt |
| 12 | max level speed SL `spd.max_sl` 126 kt | full throttle, or `engine.rpm_max` (2700) when full throttle would pass it (corrected in F10, ق104: full throttle at that speed turns past 2700) | ±5 kt |
| 13 | short-field takeoff, 5 temperatures (`perf.short_to_sl`): roll, 50 ft distance | flaps 10, brakes, full power, liftoff 51 KIAS, 56 at 50 ft | ±10 % / ±15 % |
| 14 | short-field landing (`perf.short_ldg_sl`) | 61 KIAS at 50 ft, flaps 30, idle, max brakes | ±10 % / ±15 % |
| 15 | dynamic modes | pitch pulse: q back < 10 % in 2 s; phugoid period vs π√2·V/g ±30 %, damped or neutral (the envelope, every half-cycle); dutch roll ratio/cycle < 0.7; roll mode τ < 1 s; spiral: time to double (or half) from a small bank, hands off, measured (review R5; no published number: F10 writes its bound and the reason in a decision) | as stated |
| 16 | static margin and trim range | numeric Cmα at fwd/aft CG: neutral point aft of `cg.aft_in` by ≥ 3 % MAC; hands-off trim from 1.2·Vs30 (fwd CG) to Vne (aft CG) inside trim travel | as stated |
| 17 | derivative signs | finite differences: Cmα<0, Cmq<0, Cnβ>0, Clβ<0, Clp<0, Cnr<0, Cnδa adverse | signs |
| 18 | standard-rate turn (`turn.standard_rate_dps`) at 90 KIAS | pilot, coordinated, 360° | bank = atan(ωV/g) ±1°, n = 1/cosφ ±0.02, ball < 0.1, alt ±50 ft |
| 19 | 15 kt 90° crosswind (`wind.max_demo_xwind`) takeoff and landing | pilot (wing-low) | centreline ±3 m, controls ≤ 90 % travel, no hard-point contact |
| 20 | ground | park SET holds `engine.runup_rpm` 1800 for 30 s (< 5 cm); no creep 600 s parked; full pedal turn radius = wheelbase/tan 10° ±10 %; differential brake reaches 30° | as stated |
| 21 | ground effect | induced-drag ratio vs `ge.reduction_table` | ±2 points |
| 22 | determinism | 10 min turbulent flight twice: identical JSON; serialize at 300 s + restore = same end; other seed differs | exact |
| 23 | limits/crash | scripted: Vne, flap overspeed, over-g, sink at limit, prop strike, tail strike, wingtip, terrain | event kinds |
Tests also: atmosphere (ICAO table points), airframe (S = 16.17 m² ±1 %, A, MAC, CG of standard loadings, inertia cross-check),
aero (CL curve monotone to the break, CLmax per flap, post-stall drop, symmetry), gear (static loads match CG geometry), wind
(σ within ±15 % over 10 min, zero = steady), airdata (blocked pitot, alt static tables, VSI lag), autopilot (ROL ±1°, HDG
capture overshoot ≤ 5°, ALT ±20 ft, VS ±100 fpm, FLC ±3 kt, AP DISC frees the controls, PITCH TRIM/mistrim alerts with trim failed).

### 3.1 `window.__sim` (`sim/hook.js`, the same object in Node tests)
```js
__sim.pause() / resume() / paused            // the frame loop stops stepping; rendering and inputs continue
__sim.step(n = 1)                            // n fixed 1/120 s steps (paused only) → state()
__sim.state()  // { t, x_m, y_m, z_m, alt_ft (pressure), msl_ft, agl_ft, kias, kcas, ktas, gs_kt, vs_fpm, pitch, roll, hdg, trk,
               //   alpha_deg, beta_deg, p_dps, q_dps, r_dps, nz, slip, onGround, wheels:[{id, load_n, comp_m}], flaps_deg,
               //   rpm, thrust_n, fuel_gal, mass_kg, cg_in, wind:{dir, kt}, horn, crashed, chocks }
__sim.setState(partial)                      // any of x_m, z_m, alt_ft|agl_ft, hdg, pitch, roll, kias|ktas, vs_fpm, onGround (snap
                                             // to the ground), flaps, controls; { trimmed: true } solves trim for the rest
__sim.teleport(name | {airport, runway, at}) // "ramp", "hold_09", "rwy_27", "final_3nm_27", "downwind_27", "cruise_3000"
__sim.trim({ kias, alt_ft, flaps, vs_fpm, bank })
__sim.input({ yoke, pedals, throttle, mixture, flaps, trim, park }) // through sys.set: the cockpit and cards follow
__sim.wind({ dir, kt, gust_kt, turb }) ; __sim.seed(n) ; __sim.chocks(on)
__sim.events()                               // drain the FDM/limit events
__sim.serialize() / restore(o)               // sys + fdm + autopilot + wind
```
`__flight.env` keeps returning a copy of the env handed to `sys.step` (now the FDM's).

## 4. Phase 5 outline (world, controls, audio, performance)
- **Flight screen**: the same cockpit scene and hit layer in flight (every control keeps working), plus the outside world, the
  flight controls overlay, a mission/top bar (HTML), pause, camera, mute. Landscape only with the rotate message (design doc).
- **Controls (`site/v2/flight/controls.js`)**, touch first, positions mirrored by the `اليد` setting: right thumb **yoke pad**
  (relative drag, spring to centre, optional hold lock; 2 axes → `ctl.yoke`), left thumb **throttle** slider (+ mixture in the
  sheet), **rudder** strip at the bottom (spring centre) with **brake** buttons L/R/both (on the ground), **trim** wheel strip
  (vertical drag + ±), **flaps** up/down (detents of `flaps.positions`). Edge zones only, so the cockpit hit buttons in the middle
  stay tappable; an open card/sheet sits in `.fl-dock` (ق57) and never covers the overlay. Assists (settings): auto-rudder (ball
  centring), yoke sensitivity curve. Keyboard (arrows/WASD yoke, Z/X or `,` `.` rudder, B brakes, Shift+B park, PageUp/Down or
  F2/F3 throttle, F5–F8 flaps, Home/End trim, P pause, C camera); mouse drag on the pad; Gamepad API optional. Settings in
  `birjis-flight-settings` (ق12). All inputs go through `sys.set`, so the 3D yoke/pedals/levers move.
- **Cameras**: cockpit eye + head look (existing rig; panel presets still work in flight), chase (the exterior `buildC172()` of
  `site/v2/viewer/model.js`, internal/schematic parts hidden, surfaces/prop/lights animated from `sys.out`), tower (a fixed
  point per airport in world.json). 0.5 s tween, cut under reduced motion.
- **World (`site/v2/flight/world.js` + pure `sim/markings.js`, `sim/papi.js`)**: terrain grid chunks around the aircraft from
  `groundAt` (height-band colours, a procedural canvas texture, fog), distant hills as landmarks, sky gradient + sun light;
  runways/taxiways/ramps from world.json. **Markings per FAA AC 150/5340-1M**, drawn by our own code from a `standards.markings`
  block in world.json (each dimension with its paragraph/table, verified after reading): owner-given 75 ft width, centreline
  120 ft + 80 ft gap, designation numbers 60 ft, aiming point from 1020 ft; threshold stripe count by width, stripe sizes,
  touchdown-zone and side stripes for RWY 27 (ILS = precision), non-precision set for 09; taxiway centreline and hold-short
  pattern (yellow); holding-position signs per AC 150/5340-18 (Latin text only). `sim/markings.js runwayMarkings(rwy, std)` returns
  rectangles → one merged geometry per runway (a few draw calls) and a Node test of counts/sizes. **PAPI** (`sim/papi.js`, AC
  150/5340-30 siting, AC 150/5345-28 unit): 4 units on the left of each runway end with a vertical guidance path, angles centred
  on the path (3° → 2°30′/2°50′/3°10′/3°30′, verify), harmonised with the ILS 27 glide slope; each unit white/red from the eye's
  elevation angle with a narrow pink transition; drawn as screen-size-clamped points so they read at 3–4 NM. Node test: on path
  2W2R, +0.25° 3W1R, low 4R. Buildings/tower: simple boxes from a new world.json `structures` list. No tiles, nothing fetched.
- **Audio (`site/v2/flight/audio.js`, WebAudio, generated)**: engine = one fundamental `rpm/30` Hz (the 4-cylinder four-stroke
  firing rate and the 2-blade pass rate coincide) + harmonics + filtered noise scaled by power; starter whine; wind noise ∝ TAS²; gear rumble ∝
  ground speed; touchdown chirp ∝ sink; flap motor while moving; stall horn (reed tone) from `horn`; avionics `sounds` (AP
  disconnect, marker 400/1300/3000 Hz, Morse ident 1020 Hz: ICAO Annex 10, verify), ELT sweep on 121.5. Unlocked on the first
  gesture; mute/volume in settings; suspended when hidden. No recorded sound.
- **Performance (mid-range Android: Mali-G57/Adreno 6xx class)**: 60 fps target, 30 fps floor. Budget per frame: sim ≤ 1.5 ms
  (2–3 steps), displays ≤ 3 ms (PFD ≤ 30 Hz, MFD ≤ 10 Hz, never both), render ≤ 9 ms; ≤ 150 draw calls and ≤ 300 k triangles in
  the cockpit view; DPR capped 1.5 and dropped to 1.0 after 2 s over 22 ms; no shadow maps on phones; terrain chunks rebuilt off
  the hot path (one per frame). Measure: `performance.mark` around each frame stage, `?perf=1` HUD (p50/p95, calls, triangles);
  `tests/flight_perf_test.js` (Playwright, CDP CPU throttle 4×): p95 of sim+displays JS < 6 ms, calls/triangles within budget; GPU
  time is checked by hand on a phone via Chrome remote debugging (SwiftShader numbers are not GPU numbers; say so in reports).

## 5. Phase 6 outline (missions, checklists, grading, logbook)
- **Data**: `data/checklists.json` (phases of the IM Section 4 normal procedures in our words; each item `{id, text_ar,
  controls:[ids], cond}` with `cond` on `sys.sw`/`sys.out`/FDM state, numbers as `{{v:id}}`; also fed to the MFD CHKLIST pages,
  closing the contract's known gap). `data/missions.json` (the design doc's ladder: preflight with a seeded planted defect (ق17),
  start, taxi + runup, first takeoff, pattern, landings with 0/5/10/15 kt crosswind, engine failure after takeoff, electrical
  failure, 2-leg trip, full flight, free flight): start state (cold-and-dark at a parking spot, chocks, tie-downs, pitot cover),
  weather + seed, failures with triggers, phases, criteria → `acs.*` ids, aids allowed.
- **Pure modules**: `sim/checklist.js` (auto-tick by condition, next item, out-of-order notes), `sim/mission.js` (phase machine:
  preflight → before start → start → before taxi → taxi → runup → before takeoff → takeoff → climb → pattern legs (gates from
  the runway geometry and `tpa_ft`) → approach → landing → rollout → taxi → shutdown → secure; triggers failures), `sim/score.js`
  (criteria over windows), `sim/assist.js` (coach lines: warn before deducting; "take me to it" = camera to the item's element).
- **Role from cold and dark to shutdown**: every phase is done with the real controls (no shortcut buttons): walk-around on the
  chase/exterior view with tap points (defect found → fixed), chocks off, master/avionics, priming and start (engine.js already
  models prime/flood), radio calls (training phrases, fictional freqs), taxi to the hold-short line, runup (`engine.runup_rpm`,
  `engine.mag_drop_max`, `engine.mag_diff_max` V), takeoff, pattern or trip, landing, taxi to parking, shutdown (mixture cutoff,
  mags off, master off, park SET), secure (chocks, pitot cover). Logbook stamp only after "secure".
- **ACS-style grading, only from FAA-S-ACS-6C** (decision ق30 already confirmed: takeoff Vy +10/−5 kt; pattern ±100 ft, ±10 kt;
  touchdown within 400 ft beyond a point (200 ft short field); best glide ±10 kt; navigation 3 NM, ±200 ft, ±15°). More candidates
  (steep turn 45° ±5°, ±100 ft, ±10 kt, rollout ±10°; slow flight +10/−0 kt; stall bank ≤ 20°; approach +10/−5 kt) are
  `needs_review` facts today. Rule: rows `acs.*` in the training-values file with task code (PA.IV.A …, verify letters), page,
  `verified`; **only verified rows deduct**; unverified ones coach only. Measurement windows and the grace time outside a
  tolerance (e.g. 3 s) are game rows (`score.*`); grade S/A/B/C thresholds game. Debrief = self-assessment first, then each
  criterion with its measured value and rule, one tip, retry without reload.
- **Logbook**: summary in `birjis-v2-progress.flight` (ق12/ق21: per mission best grade, attempts, hours, last 10 flights; the
  server ignores it); detailed entries in a new local-only key `birjis-flight-log` = `{v:1, entries:[{date, mission, dep, arr,
  hobbs_h, air_h, landings, grade, criteria}]}` capped at 200; settings `birjis-flight-settings`. Old keys are read, never
  written or deleted: `atlas-fly-best` and `birjis-xp` (`aw["c7land:c172"]`) appear as "from the old app" rows. Every read in
  try/catch; a corrupt key is ignored, not overwritten. Hobbs from `sys.out.eng.hobbs_h` delta; air time from liftoff/touchdown.

## 6. Commit-sized steps (in order; each one improvement, each with its tests; docs in their own commit per group)
**Phase 4**
| step | change | files |
|---|---|---|
| F0 | contract section "Phase 4" (module APIs above), decisions ق74+ | docs/flight-contract.md, docs/flight-decisions.md |
| F1 | all Phase 4 rows added at once (initial values), game-row prefixes | data/c172s-training-values.json, tests/sim/params.test.mjs |
| F2 | atmosphere module | sim/atmosphere.js, tests/sim/atmosphere.test.mjs |
| F2b | systems/modes/main use it (no behaviour change) | sim/systems.js, site/v2/flight/modes.js, main.js |
| F3 | vec + airframe (geometry, panels, contacts, mass/CG/inertia) | sim/vec.js, sim/airframe.js, tests/sim/airframe.test.mjs |
| F4 | aero (panels, stall, post-stall, controls, ground effect, propwash) | sim/aero.js, tests/sim/aero.test.mjs |
| F5 | ground + gear | sim/ground.js, sim/gear.js, tests/sim/gear.test.mjs |
| F6 | wind and turbulence | sim/wind.js, tests/sim/wind.test.mjs |
| F7 | rigid body, RK4, events, env, serialize | sim/fdm.js, tests/sim/fdm.test.mjs |
| F8 | trim solver + test pilot | sim/trim.js, tests/sim/lib/pilot.mjs, tests/sim/trim.test.mjs |
| F9 | systems: `out.eng.thrust_n/prop_torque_nm`, `env.ap_trim` autotrim, ELT AUTO on crash g | sim/systems.js, tests/sim/systems.test.mjs |
| F10 | calibrator + calibrated values (one commit per stage 1–6 above) | tools/flight/fdm_calibrate.mjs, data/…values.json, tests/sim/fdm_calibration.test.mjs |
| F11 | airdata (ADC/standby, failures, slip, AoA) | sim/airdata.js, modes.js (re-export), tests/sim/airdata.test.mjs |
| F12 | autopilot servo law | sim/autopilot.js, tests/sim/autopilot.test.mjs |
| F13 | loop (order, pause, whole serialize) + a scripted cold-start-to-landing Node test | sim/loop.js, tests/sim/loop.test.mjs |
| F14 | hook + main.js: `loop.step` replaces `sys.step(STEP, ENV)`, chocks on the cockpit screen, view from airdata, `window.__sim` | sim/hook.js, main.js, tests/flight_sim_hook_test.js |
| F15 | docs: contract/decisions/report for phase 4 | docs |
**Phase 5**: W0 world.json `standards`/`structures` + papi/markings rows; W1 `sim/markings.js` + test; W2 `sim/papi.js` + test;
W3 world.js terrain/sky/fog + floating origin; W4 runways/taxiways/markings/signs/buildings; W5 PAPI render; W6 controls.js
(touch/keyboard/mouse) + settings; W7 flight screen in main.js (start card «طيران حر», pause, top bar); W8 cameras (chase/tower)
+ exterior animation; W9 audio.js; W10 perf HUD, adaptive DPR, `tests/flight_perf_test.js`; W11 flight Playwright test
(take off, circuit, land on the hook); docs.
**Phase 6**: M0 `acs.*`/`score.*` rows; M1 checklists.json + checklist.js + MFD CHKLIST wiring; M2 score.js; M3 missions.json +
mission.js; M4 assist.js + coach bubble; M5 briefing/debrief screens; M6 logbook.js + storage + legacy read; M7 preflight
walk-around (exterior tap points, planted defect); M8 radio phrases; M9 full flight + free flight; docs.

**Parallel lanes (no shared files)**: after F1 (rows pre-added, so later edits change values on their own lines and merge
cleanly): lane A F2→F2b, lane B F3→F4, lane C F5, lane D F6, lane E F11 (needs F2 only). F7 joins A–D; F8, F10, F12, F13 follow
F7 (F12 can run beside F10). F9 and F14 touch the hot files (`systems.js`, `main.js`): only after the buttons phase is merged,
one at a time. Phase 5: W1/W2 (sim), W6 (controls.js), W9 (audio.js), W8 (camera.js) in parallel; W3–W5 serial (world.js);
W7 last (main.js). Phase 6: M1, M2, M6 in parallel; M3 after M1+M2; M4/M5 after M3. Never two Playwright tests at once.

## 7. Risks and open questions (each decided)
1. **Two climb numbers disagree** (spec 730 fpm vs max-ROC table ≈ 802 at 15 °C): calibrate to the band [730, 802]; note it.
   *Corrected in F10 (ق104):* they agree; the table interpolated to 15 °C gives 729 fpm, so the target is 730 ±3 %.
2. **Glide ratio is a chart reading** (`verified:false`): best-glide *speed* (V) drives the fit; ratio ±10 % and flagged.
3. **No public inertia, derivatives or control travels for the 172S**: derive from geometry (strip panels, lumped masses); travels
   from TCDS 3A12 once read, else estimates marked game; handling "feel" checked by the mode tests, not by numbers we do not have.
4. **Stiff gear vs 1/120 s**: RK4 + velocity ramps + stiction anchors; a parked-jitter test (< 1 mm over 600 s). If it fails,
   sub-step the gear only (2 × 1/240) inside the FDM, keeping the outer 1/120.
5. **Systems env is constant inside one `sys.step`**: the loop calls it per 1/120 step (as main.js already does); thrust lags one
   step: accepted.
6. **Cross-browser determinism**: bit-exact replay is promised in Node/V8 only (Math.sin/exp may differ in the last ulp on
   JavaScriptCore). The logbook stores results, never input replays.
7. **Spins/post-stall**: emerge from the panel model but are not calibrated; missions avoid spins; a test checks a 2 s incipient
   spin recovers in ≤ 2 turns with PARE inputs, so a student is never trapped.
8. **Cockpit screen would roll away** once the FDM is in: chocks on the cockpit screen; the flight screen removes them in preflight.
9. **Hot files** (`main.js`, `systems.js`, `ui.js`, contract/decisions) are being edited by the buttons phase: pure modules first;
   F9/F14 only after its merge; one docs commit per group.
10. **Value-file conflicts**: all rows added in F1/W0/M0; parallel steps change values in place (one row per line, enforced).
11. **ACS tolerances are not aircraft numbers**: still kept as `acs.*` rows in the same file (one loader `P.v`, the same row tests;
    the file's `about` line says so); only verified rows deduct.
12. **Pressure vs true altitude** for non-standard QNH: env `alt_ft` stays pressure altitude (today's meaning); add `msl_ft`,
    `agl_ft`; missions use standard QNH until a weather step revisits the avionics' use of altitude.
13. **Bundle size** (ق22): the viewer imports the whole values file; ~120 new rows ≈ a few KB; accept, record in decisions.
14. **Old app**: `src/js/161*`, `186m–o` untouched; their tests (`npm run test:fly`) keep passing; nothing imported from them.
15. **Phone performance unknown until measured on a device**: budgets above, adaptive DPR, and a written statement in every report
    that SwiftShader timings are not phone GPU timings.
16. **Sources not opened from this session** (TCDS 3A12, TCDS E-286, AC 150/5340-1M/-30/-18, 5345-28, MIL-F-8785C, 14 CFR
    23.473/23.303 pre-Amdt 64, PHAK ch.5 table, ICAO Annex 10 tones): every number from them enters `verified:false` with the
    exact document/paragraph to check, and becomes `true` only after a session reads it (ق19 pattern).
