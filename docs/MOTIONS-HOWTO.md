# Writing a lesson's motion

The contract is `tools/SPEC.md`. This page is the short way: what to make, with what, and how to check it. Owner's rule 7: every lesson has a motion of its own.

## What a motion is

One picture that the student drags from start to end, in 3 to 8 steps. It shows the **one thing in the lesson that words explain badly**: an order, a direction, a cause and its result, what moves when. It is not a slide show of the lesson's text and not a copy of the lesson's lab (`grep '"E067"' src/js/186k5*.js` shows what the lab already does).

- **Direction and order must be right.** A motion that turns the wrong way teaches a wrong thing. Take each direction and order from the lesson's own text and its sources; if the lesson does not say it, look it up in the source it cites (`content/sources.json`), and if no public source says it, do not show it.
- Only `body[]` gets one new block, by `tools/motion/put.mjs`. **Never change the lesson's text, id, title, quiz or anything else.** If the lesson's text looks wrong, report it, do not fix it.
- No number of the aircraft without a fact. In a step: `{{fact:key}}`; in the picture: `env.fact("key")` with the key in the scene's `facts`. Only `verified` facts (`content/facts/c172s.json`, `content/facts.d/*.json`). A made-up number is never drawn, not even as "an example"; a gauge may stand without numbers. Counts of things in plain sight (four cylinders, two tanks) are fine.
- No company names or logos, no part numbers, no torque or tension values. Nothing that says the content is approved by an authority.
- A motion about paperwork or law still moves something real: the sheet that goes from hand to hand, the date that runs out, the aircraft that may or may not fly.

## The files of one motion

1. `site/v2/motion/scenes/<id>.js`: the drawing. `<id>` is a short name of the subject (`compression_test`), not the lesson's id. Models to follow: `compression_test.js` (diagram), `crosswind_landing.js` (flight, two views), `aileron_roll.js` (3D aircraft above, drawing below), `fuel_flow.js` (flow), `wheel_explode.js` (own 3D object), `pfd_attitude.js` (display).
2. The block, in a JSON file of your own outside the repository, put into the lesson with `node tools/motion/put.mjs <file.json>`:

```json
[{ "id": "E067", "after": 3, "block": { "kind": "diagram", "scene": "compression_test",
  "caption": "…", "caption_en": "…",
  "steps": [ { "at": 0, "text": "…", "text_en": "…" }, { "at": 0.4, "show": 0.6, "text": "…", "text_en": "…" } ] } }]
```

`after` is the index in `body[]` (counted without motions) of the block it follows: the paragraph it explains, or the `diagram` block of the same subject. `kind` is one of `model`, `explode`, `flow`, `cockpit`, `flight`, `diagram`, the same in the scene. `at` starts at 0 and rises, all under 1. `show` is where the picture rests when the student opens that step (above its `at`, not past the next one); without it the picture rests just before the next step, so the step's own movement must be finished there.

**Texts.** Arabic: simple and exact, the lesson's own terms, 8 to 22 words a step (40 at most), present tense, addressing the student in the masculine singular like the lesson («تدير العجلة…»). English: natural, the lesson's English terms, the same facts and the same digits. The picture and the words must say the same thing at the same moment.

**The words are paid text**: captions and steps live only in the lesson file. In the scene file there are only short names (1 to 4 words) in `labels: { "عربي": "English" }`.

## The scene

```js
import { seg, split, z1, tags, side, arrow } from "../draw.js";
export default { id, kind, dur: 16 /* seconds of one play, 12 to 24 */, labels: {…}, facts: […],
  draw(g, W, H, p, C, env) { … } };
```

- `draw` is a pure function of `p` (0..1): no clock, no chance, no state kept, no DOM. Dragging back gives the same picture. `seg(p, a, b)` is an eased 0..1 between two places, `segLin` a straight one. Flowing things take their place from `p * something` (`pipe(…, k)`, `wind(…, k)`), never from time.
- **The stage** is W × H px: about 358 × 358 on a phone (340 at least), 673 × 421 or 673 × 242 on a wide screen, 760 × 428 at most. Lay it out from W and H: `split(W, H, a)` gives two boxes, side by side when wide, one above the other on a phone; `fit(box, w, h)` scales a drawing made in its own units; `z1(W, H)` is the scale. Fill the stage: a small drawing in an empty stage looks unfinished.
- **Names**: `const T = tags(g, W, H, C, env)`; `T("الاسم", x, y, { at: "tbrl", d, c, lead, mw })` writes a name beside its point where it is free, never cut and never on another name. Call `T.keep([x, y, w, h])` first for what no name may cover. 12 to 16 px; nothing under 11 px. Show a name when it matters and at most five at once. `label(…)` puts a text at an exact place.
- **Colours** only from `C`: `ink`, `muted`, `line`, `panel`, `bg`; `accent` (amber) marks what the step talks about; `fuel`, `hyd` (green), `ctrl` (blue), `sys` (teal), `struct` (grey) for systems. `power` (red) only for a warning or a real danger, `caution` only for a caution. `alpha(c, a)` and `mix(a, b, t)` for shades.
- Keep it small: aim for 3500 bytes packed, 6000 at most. **Read `site/v2/motion/draw.js` and `kit.js` first**: the aircraft from the side, above, behind and in front, runway, sky, cloud, tower, dial, bar, lamp, switch, lever, compass and course needle, horizon, paper, checklist, person, tick, cross, cog, spring, nut, wrench, wheel, pulley, tank, battery, pipe, cylinder with valves, axes and curve are there. If a drawing that three or more scenes need is missing, write it inside your own scene and say so in your report; do not edit `draw.js`, `kit.js`, `scenes/index.js` or other scenes.
- Views: in `side()` the nose is to the left and positive pitch is nose up. In `top()` heading 0 is up. In `rear()` you look forward from behind: the aircraft's left wing is on the left, positive bank is right wing down, `ail` + is wheel right (right aileron up), `rud` + is right. `sideAt(part, …)` and `topAt(part, …)` give the place of a part on that picture.

## The real 3D aircraft in a scene

`three: "aircraft"` with `view(p, C)` draws the app's own model (never the same as a flat copy: prefer it whenever the lesson is about a real part of this aircraft). `rect(W, H)` gives its box on the stage (the rest is yours, in `over(g, W, H, p, C, env)`); `env.at("part", "R")` gives the px place of a part.

`view` returns `{ anim, move, explode, only, ghost, solid, glow, cam }`:
- `anim: { aileron, elevator, rudder, wing_flaps, propeller }`: 0..1. **`aileron` 0 = right aileron up and left down (wheel right), 0.5 neutral, 1 = the other way. `elevator` 0 = trailing edge up (nose up), 0.5 neutral, 1 = down. `rudder` 0 = trailing edge to the left (nose left), 0.5 neutral, 1 = to the right. `wing_flaps` 0 = up, 1 = fully down. `propeller` = turns.** No other part turns by itself.
- `move: { part: [forward, up, right] }` metres. `explode` 0..1 moves every part along its own direction (last column of the table).
- `only: [parts]` draws nothing else; `ghost: "rest"` or `[parts]` draws them as a faint skin; `solid: [parts]` keeps them solid; `glow: { part: C.accent }` lights them. Inner parts (`int`) are drawn only when named in `only`, `solid` or `glow`.
- `cam: { fit: [parts], side: "R", dir: [forward, up, right], k: 1.1, fov: 28 }`: looks at the box of those parts from that direction; `k` under 1 is nearer. `dir: [-1, 0.4, 0]` is from behind and above, `[0.8, 0.4, 1]` from the front right.

`three: "prop"` with `build(THREE) -> { root, at }` and `pose(o, p) -> { pos, target, fov }` is an object built for the scene (see `wheel_explode.js`), for a part whose inside the model does not have.

## Check it, look at it

```
export NODE_PATH=$(npm root -g)
node tools/motion/look.cjs E067 E048 --out <your folder>      # about 5 s flat, 20 s with 3D; reads your files as they are, no build
```

It checks the block, the facts, both languages, the names (cut, on each other, too small, at five sizes over the whole run) and that the picture is the same when dragged back; and it draws a sheet: a phone in Arabic at every step's resting place, and a wide stage in English. `--p 0.1,0.2,0.3` draws other places. **Open the sheet and look at it**, then ask: does the picture alone show the idea? Does each step's picture say what its words say? Is each direction right? Is anything crossing a name, hidden, tiny, or empty? Is the stage full? Fix and look again until it is good.

**What the first 37 reviews had to fix most**, so check these yourself before you finish:

- Two steps that rest on the same picture: each step must leave something new to see.
- The cause is missing: something slips, stops or fails and neither the picture nor the words say why.
- Red used for normal heat or for a part that works. Red is only danger, a fault or a warning.
- A name written on the thing it names, over a crack, a needle or a gauge, or pointing at the wrong thing.
- A name that differs from the lesson's own term for the part (read the Arabic text, `content/glossary.json`, `content/c172/parts/<part>.json`).
- A turning or flow arrow that no source gives. Leave the arrow out, or find the source.
- The wide stage: the drawing small in the middle, or cut at the right edge. Look at the wide pictures too.
- A picture that shows a thing the step does not mention, or the step names three things and the picture shows one.

A scene that is not in `scenes/index.js` yet gives "unknown scene" in `validate:content`; that is expected while you work (the list is written afterwards by `node tools/motion/index.mjs`).

## The parts of the 3D aircraft

Centre and size in metres (forward, up, right); all pieces of a part together, so a part on both wings has its centre in the middle (use `cam.side`). `explode` is the direction it leaves in, in the app's axes (right, up, back), 0 = it stays.

| part | layer | pieces | centre | size | explode |
|---|---|---|---|---|---|
| `accessory_housing` | int | 1 | 3.02, 1.37, 0 | 0.1, 0.24, 0.22 | 0, 0, -0.14 |
| `aileron` | ext | 2 | 0.92, 2.05, 0 | 0.67, 0.16, 10.49 | 0.2, 0.02, 0.04 |
| `aileron_hinge` | ext | 2 | 1.04, 2.09, 0 | 0.4, 0.09, 10.02 | -0.2, 0.05, 0.04 |
| `aileron_pushrod` | ext | 2 | 1.07, 2.02, 0 | 0.18, 0.08, 7.73 | -0.2, 0, 0.04 |
| `air_box` | int | 1 | 3.5, 1.1, 0 | 0.2, 0.12, 0.22 | 0 |
| `alternate_air_door` | int | 1 | 3.39, 1.1, 0.12 | 0.02, 0.06, 0.08 | 0 |
| `alternator_belt` | int | 1 | 3.75, 1.37, -0.09 | 0.1, 0.23, 0.21 | 0, 0, -0.14 |
| `alternator_control_unit` | int | 1 | 2.92, 1.27, -0.3 | 0.04, 0.08, 0.1 | 0 |
| `audio_panel` | int | 4 | 2.48, 1.32, -0.04 | 0.02, 0.22, 0.04 | 0, 0.01, 0.06 |
| `aux_fuel_pump` | int | 1 | 2.64, 0.56, 0.12 | 0.12, 0.07, 0.07 | 0 |
| `baggage_compartment` | int | 1 | 0.25, 0.9, 0 | 0.52, 0.5, 0.64 | 0, 0.04, 0.02 |
| `baggage_door` | ext | 4 | 0.4, 0.89, -0.47 | 0.44, 0.59, 0.15 | -0.04, 0, 0 |
| `baggage_door_latch` | ext | 2 | 0.26, 0.81, -0.49 | 0.09, 0.05, 0.02 | -0.06, 0, 0 |
| `baggage_net` | int | 2 | 0.29, 0.95, 0 | 0.62, 0.65, 0.84 | 0, 0.07, 0.02 |
| `battery` | int | 1 | 2.99, 1.33, -0.3 | 0.18, 0.16, 0.12 | 0.02, 0.05, -0.04 |
| `beacon_light` | ext | 1 | -3.58, 2.34, 0 | 0.07, 0.07, 0.07 | 0, 0.09, 0.05 |
| `bellcrank` | int | 2 | 1.23, 2.05, 0.02 | 0.16, 0.02, 7.84 | -0.18, 0.02, 0 |
| `belt_buckle` | int | 4 | 1.6, 0.89, 0 | 0.19, 0.14, 1.01 | 0, 0.08, 0 |
| `brake_caliper` | int | 1 | 1.6, 0.25, 0 | 0.09, 0.14, 2.42 | 0, -0.05, -0.04 |
| `brake_disc` | int | 2 | 1.54, 0.22, 0 | 0.17, 0.17, 2.48 | -0.04, -0.06, 0 |
| `brake_line` | int | 2 | 1.55, 0.42, 0 | 0.17, 0.4, 2.31 | 0, -0.08, 0.02 |
| `brake_lining` | int | 2 | 1.59, 0.24, 0 | 0.06, 0.12, 2.42 | 0, -0.08, -0.03 |
| `brake_master_cylinder` | int | 1 | 2.69, 0.88, -0.27 | 0.08, 0.12, 0.21 | 0, -0.01, -0.02 |
| `breather_tube` | ext | 2 | 2.99, 0.71, -0.06 | 0.13, 0.36, 0.02 | 0, 0.08, -0.02 |
| `cabin_air_inlet` | ext | 4 | 2.21, 1.95, 0 | 0.02, 0.04, 1.61 | -0.18, 0.02, -0.02 |
| `cabin_door` | ext | 8 | 1.63, 1.19, 0 | 0.9, 1.02, 1.12 | -0.04, 0, 0 |
| `cabin_heat_air_controls` | int | 1 | 2.49, 1.14, 0.09 | 0.04, 0.02, 0.08 | 0 |
| `cabin_step` | ext | 2 | 1.54, 0.41, 0 | 0.16, 0.1, 1.97 | 0, -0.02, -0.01 |
| `camshaft` | int | 1 | 3.38, 1.47, 0 | 0.6, 0.02, 0.02 | 0, 0, -0.14 |
| `center_pedestal` | int | 3 | 2.28, 0.83, 0 | 0.47, 0.43, 0.13 | 0, 0, 0.07 |
| `com_antenna` | ext | 2 | 1.16, 2.18, 0 | 0.33, 0.32, 1.01 | -0.18, 0.05, 0.01 |
| `connecting_rod` | int | 4 | 3.38, 1.37, 0 | 0.42, 0.02, 0.37 | 0, 0, -0.14 |
| `control_cable` | int | 3 | -0.08, 1.31, 0 | 5.57, 1.5, 7.71 | -0.18, 0.02, 0 |
| `control_lock` | int | 1 | 2.44, 1.22, -0.3 | 0.18, 0.02, 0.03 | 0, 0, 0.04 |
| `control_wheel` | int | 1 | 2.43, 1.19, 0 | 0.22, 0.14, 0.79 | 0, 0.02, 0.04 |
| `cooling_air_inlet` | ext | 1 | 3.69, 1.38, 0 | 0.06, 0.12, 0.67 | 0, 0.11, -0.07 |
| `cooling_air_outlet` | ext | 2 | 2.95, 0.62, 0 | 0.15, 0.07, 0.43 | 0, 0.09, 0 |
| `courtesy_light` | ext | 4 | 1.33, 1.89, 0 | 0.1, 0.02, 2.65 | -0.18, 0, 0 |
| `cowl_fastener` | ext | 4 | 3.18, 1.1, 0 | 0.56, 0.93, 1.06 | 0.01, 0.12, -0.04 |
| `cowl_lower` | ext | 1 | 3.26, 0.92, 0 | 0.77, 0.64, 1.06 | 0, 0.07, -0.05 |
| `cowl_upper` | ext | 1 | 3.26, 1.32, 0 | 0.76, 0.48, 1.06 | 0, 0.17, -0.04 |
| `cowling_baffling` | ext | 4 | 3.34, 1.08, 0 | 0.94, 0.97, 1.06 | 0, 0.11, -0.04 |
| `crankcase` | int | 1 | 3.38, 1.37, 0 | 0.62, 0.3, 0.24 | 0, 0, -0.14 |
| `crankshaft` | int | 1 | 3.38, 1.37, 0 | 0.86, 0.16, 0.05 | 0, 0, -0.14 |
| `cylinder_assembly` | int | 1 | 3.38, 1.37, 0 | 0.58, 0.18, 0.78 | 0, 0, -0.14 |
| `data_plate` | ext | 2 | -1.91, 0.91, -0.23 | 0.11, 0.07, 0.03 | -0.02, 0, 0 |
| `defroster_outlets` | int | 1 | 2.61, 1.47, 0 | 0.04, 0.01, 0.62 | 0 |
| `disc_brake` | int | 1 | 1.6, 0.25, 0 | 0.05, 0.07, 2.42 | 0, -0.06, 0 |
| `dome_light` | int | 3 | 1.09, 1.87, 0 | 0.13, 0.09, 0.08 | 0, -0.02, 0 |
| `door_handle_exterior` | ext | 4 | 1.39, 1.23, 0 | 0.19, 0.06, 1.13 | 0.07, 0, 0 |
| `door_handle_interior` | int | 6 | 1.71, 1.13, 0 | 0.44, 0.16, 1.07 | 0.02, 0.01, 0 |
| `door_hinge` | ext | 4 | 2.08, 1.04, 0 | 0.1, 0.45, 1.14 | 0.07, 0, -0.01 |
| `door_seal` | ext | 2 | 1.63, 1.19, 0 | 0.91, 1.02, 1.12 | 0.07, 0, 0 |
| `door_stop` | int | 4 | 2, 1, 0 | 0.28, 0.06, 1.07 | 0.01, 0.01, 0 |
| `door_window` | ext | 1 | 1.63, 1.5, 0 | 0.89, 0.39, 1.11 | 0.08, 0, 0 |
| `dorsal_fin` | ext | 1 | -1.32, 1.32, 0 | 2.76, 0.79, 0.08 | 0, 0.07, 0.03 |
| `elevator` | ext | 1 | -3.2, 0.88, 0 | 0.48, 0.08, 3.01 | 0, 0, 0.08 |
| `elt` | int | 1 | -0.61, 1, 0 | 0.18, 0.1, 0.1 | 0, 0.05, 0 |
| `elt_antenna` | ext | 1 | -0.24, 1.38, 0.18 | 0.2, 0.26, 0.08 | 0, 0.02, 0 |
| `engine_fuel_pump` | int | 1 | 2.95, 1.29, -0.08 | 0.05, 0.06, 0.06 | 0, 0, -0.14 |
| `engine_mount` | int | 1 | 2.99, 1.32, 0 | 0.2, 0.4, 0.62 | 0, 0, -0.07 |
| `exhaust_riser` | int | 1 | 3.38, 1.16, 0 | 0.45, 0.33, 0.63 | 0 |
| `external_power_receptacle` | ext | 1 | 3.08, 0.98, -0.51 | 0.11, 0.12, 0.02 | -0.04, 0, 0 |
| `fin_tip` | ext | 1 | -3.41, 2.25, 0 | 0.42, 0.1, 0.08 | 0, 0.04, 0.01 |
| `fire_extinguisher` | int | 3 | 1.78, 0.69, -0.01 | 0.29, 0.14, 0.1 | 0, 0.05, 0.05 |
| `firewall` | int | 1 | 2.89, 1.08, 0 | 0, 0.87, 0.94 | 0, 0, -0.02 |
| `flap_switch_indicator` | int | 1 | 2.5, 1.16, 0.08 | 0.02, 0.06, 0.03 | 0 |
| `floor_panel` | int | 4 | 1.71, 0.62, 0 | 1.79, 0, 0.89 | 0, 0.04, 0 |
| `front_passenger_seat` | int | 1 | 1.67, 1.06, 0.26 | 0.59, 0.81, 0.45 | 0.09, 0.05, 0 |
| `front_spar` | int | 2 | 1.82, 2.02, 0 | 0.08, 0.19, 10.4 | -0.18, 0.02, 0 |
| `fuel_air_control_unit` | int | 1 | 3.43, 1.1, 0 | 0.1, 0.07, 0.1 | 0, 0, -0.14 |
| `fuel_cap_placard` | ext | 2 | 1.71, 2.07, 0 | 0.07, 0.01, 1.89 | 0, 0.1, 0 |
| `fuel_distribution_valve` | int | 1 | 3.38, 1.52, 0 | 0.05, 0.04, 0.05 | 0, 0, -0.14 |
| `fuel_filler_cap` | ext | 2 | 1.8, 2.07, 0 | 0.08, 0.02, 1.84 | -0.18, 0.1, 0 |
| `fuel_injection_nozzle` | int | 1 | 3.34, 1.42, 0 | 0.41, 0.03, 0.74 | 0, 0, -0.14 |
| `fuel_reservoir_tank` | int | 1 | 1.97, 0.56, 0 | 0.16, 0.07, 0.14 | 0 |
| `fuel_sampler_drain` | ext | 3 | 2.21, 1.23, 0 | 1.5, 1.3, 1.82 | -0.18, -0.01, 0 |
| `fuel_selector_drain` | int | 2 | 2.14, 0.54, 0 | 0.04, 0.19, 0.04 | 0, 0.01, 0 |
| `fuel_selector_valve` | int | 1 | 2.14, 0.65, 0 | 0.08, 0.03, 0.08 | 0, 0.04, 0 |
| `fuel_shutoff_valve` | int | 1 | 2.76, 0.59, 0.06 | 0.04, 0.05, 0.04 | 0 |
| `fuel_strainer` | int | 1 | 2.95, 0.8, -0.2 | 0.06, 0.08, 0.06 | 0 |
| `fuel_tank` | int | 5 | 2.32, 1.3, 0 | 2.26, 1.55, 3.66 | -0.18, 0.08, 0 |
| `fuel_vent_line` | ext | 1 | 1.51, 1.88, -2.29 | 0.11, 0.16, 0.02 | -0.2, 0.07, 0 |
| `fuselage` | ext | 6 | -0.31, 1.22, 0 | 6.37, 1.46, 1.11 | 0 |
| `g1000_displays_gi275` | ext | 1 | 2.5, 1.27, -0.03 | 0.01, 0.31, 0.69 | 0, 0.02, 0.04 |
| `gear_leg_fairing` | ext | 1 | 1.48, 0.53, 0 | 0.34, 0.25, 1.81 | 0, -0.06, -0.04 |
| `glareshield` | ext | 1 | 2.53, 1.48, 0 | 0.23, 0.06, 0.85 | 0, 0.02, 0.07 |
| `gps_antenna` | ext | 4 | 1.8, 2.07, 0 | 0.13, 0.03, 0.09 | -0.18, 0.05, 0 |
| `headliner` | int | 2 | 1.45, 1.81, 0 | 1.43, 0.16, 0.9 | 0, -0.04, 0 |
| `headrest` | int | 1 | 0.97, 1.47, 0 | 0.95, 0.29, 0.76 | 0, 0.08, 0.01 |
| `horizontal_stabilizer` | ext | 1 | -2.58, 0.88, 0 | 0.76, 0.11, 3 | 0, 0, 0.05 |
| `ignition_harness` | int | 1 | 3.28, 1.49, 0 | 0.65, 0.12, 0.77 | 0, 0, -0.14 |
| `ignition_switch` | int | 1 | 2.49, 1.14, -0.37 | 0.02, 0.04, 0.04 | 0 |
| `induction_air_filter` | int | 1 | 3.64, 1.12, 0 | 0.03, 0.08, 0.2 | 0 |
| `inertia_reel` | int | 4 | 1.05, 1.4, 0 | 0.95, 0.95, 0.88 | 0, 0.03, 0 |
| `instrument_panel` | int | 1 | 2.53, 1.25, 0 | 0.08, 0.41, 0.84 | 0, 0, 0.04 |
| `intake_pipe` | int | 1 | 3.38, 1.21, 0 | 0.43, 0.24, 0.74 | 0, 0, -0.14 |
| `intercylinder_baffle` | int | 1 | 3.38, 1.37, 0 | 0.28, 0.16, 0.76 | 0, 0, -0.14 |
| `landing_taxi_lights` | ext | 2 | 2.16, 2, -2.77 | 0.11, 0.13, 0.34 | -0.18, 0.02, -0.03 |
| `light_lens` | ext | 2 | 2.16, 2, -2.77 | 0.13, 0.15, 0.37 | -0.18, 0.02, -0.05 |
| `magnetic_compass` | int | 6 | 2.53, 1.6, 0 | 0.08, 0.11, 0.07 | 0, 0.03, -0.01 |
| `magnetos` | int | 1 | 2.95, 1.47, 0 | 0.07, 0.07, 0.23 | 0, 0, -0.14 |
| `main_axle` | int | 2 | 1.54, 0.22, 0 | 0.11, 0.11, 2.74 | -0.05, -0.09, 0 |
| `main_gear_strut` | ext | 1 | 1.56, 0.44, 0 | 0.15, 0.4, 2.41 | 0, -0.05, 0 |
| `main_wheel_tire` | ext | 1 | 1.54, 0.22, 0 | 0.44, 0.44, 2.73 | 0, -0.09, 0 |
| `marker_antenna` | ext | 2 | -0.36, 0.54, 0 | 0.28, 0.06, 0.05 | 0, -0.02, 0 |
| `master_avionics_switches` | int | 1 | 2.5, 1.14, -0.29 | 0.02, 0.05, 0.07 | 0 |
| `mfd_screen` | int | 6 | 2.48, 1.32, 0.17 | 0.02, 0.22, 0.3 | 0, 0.04, 0.06 |
| `mixture_control` | int | 2 | 2.45, 1.09, 0.04 | 0.09, 0.04, 0.04 | 0, 0, 0.06 |
| `muffler_heat_shroud` | int | 1 | 3.36, 0.96, 0 | 0.36, 0.14, 0.14 | 0 |
| `nav_antenna` | ext | 2 | -3.72, 2.23, 0 | 0.44, 0.03, 0.89 | 0, 0.07, 0.05 |
| `navigation_lights` | ext | 2 | 1.96, 2.07, 0 | 0.03, 0.03, 10.95 | 0.21, 0.02, -0.02 |
| `nose_axle` | int | 1 | 3.19, 0.18, 0 | 0.04, 0.04, 0.19 | 0.04, -0.1, -0.02 |
| `nose_gear_fork` | ext | 1 | 3.14, 0.3, 0 | 0.13, 0.24, 0.18 | 0, -0.07, -0.02 |
| `nose_gear_strut` | ext | 1 | 3.09, 0.53, 0 | 0.11, 0.25, 0.07 | 0, -0.05, -0.02 |
| `nose_strut_piston` | int | 1 | 3.1, 0.52, 0 | 0.11, 0.23, 0.06 | 0, -0.07, -0.03 |
| `nose_strut_valve` | int | 2 | 3.07, 0.66, 0 | 0.07, 0.09, 0.07 | 0, -0.03, -0.02 |
| `nose_wheel_fairing` | ext | 1 | 3.11, 0.27, 0 | 0.78, 0.3, 0.21 | 0, -0.07, -0.1 |
| `nose_wheel_tire` | ext | 1 | 3.19, 0.18, 0 | 0.36, 0.36, 0.13 | 0, -0.1, -0.02 |
| `oat_probe` | ext | 1 | 1.89, 2.07, 0.17 | 0.03, 0.05, 0.03 | 0.18, 0.05, 0 |
| `oil_access_door` | ext | 3 | 3.11, 1.51, 0.28 | 0.17, 0.07, 0.15 | 0.02, 0.14, -0.04 |
| `oil_cooler` | int | 1 | 2.95, 1.43, 0.28 | 0.03, 0.14, 0.2 | 0, 0, -0.14 |
| `oil_cooler_bypass_valve` | int | 1 | 2.98, 1.47, 0.2 | 0.03, 0.05, 0.03 | 0, 0, -0.14 |
| `oil_filler_dipstick` | int | 1 | 3.1, 1.44, 0.1 | 0.08, 0.19, 0.1 | 0, 0, -0.14 |
| `oil_filter` | int | 1 | 2.96, 1.44, -0.06 | 0.07, 0.07, 0.07 | 0, 0, -0.14 |
| `oil_pump` | int | 1 | 2.95, 1.29, 0 | 0.05, 0.06, 0.06 | 0, 0, -0.14 |
| `oil_sump_screen` | int | 1 | 3.4, 1.16, 0 | 0.4, 0.1, 0.2 | 0, 0, -0.14 |
| `overhead_vent` | int | 4 | 1.69, 1.78, 0 | 0.75, 0.08, 0.87 | 0, -0.02, 0 |
| `pfd_screen` | int | 6 | 2.48, 1.32, -0.24 | 0.02, 0.22, 0.3 | 0, 0.04, 0.06 |
| `pilot_seat` | int | 1 | 1.67, 1.06, -0.26 | 0.59, 0.81, 0.45 | -0.09, 0.05, 0 |
| `piston_rings` | int | 4 | 3.38, 1.37, 0 | 0.53, 0.13, 0.49 | 0, 0, -0.14 |
| `pitot_mast` | ext | 1 | 1.85, 1.84, -1.66 | 0.14, 0.12, 0.07 | -0.02, -0.03, 0.02 |
| `pitot_static` | ext | 2 | 2.25, 1.51, -1.1 | 0.86, 0.83, 1.14 | -0.2, -0.01, 0 |
| `power_distribution_jbox` | int | 1 | 2.93, 1.11, 0.3 | 0.06, 0.16, 0.16 | 0 |
| `propeller` | ext | 2 | 3.85, 1.37, 0 | 0.09, 0.7, 1.7 | 0, 0, -0.25 |
| `propeller_tip` | ext | 1 | 3.84, 1.37, 0 | 0.02, 0.71, 1.82 | 0, 0, -0.28 |
| `pulley` | int | 1 | 0.14, 1.2, 0 | 3.99, 1.33, 0.9 | 0 |
| `rear_seat` | int | 1 | 0.82, 1.04, 0 | 0.59, 0.84, 0.96 | 0, 0.06, -0.05 |
| `rear_side_window` | ext | 1 | 0.78, 1.4, 0 | 0.68, 0.3, 1.11 | 0.04, 0, 0 |
| `rear_spar` | int | 2 | 1.23, 2.02, 0 | 0.28, 0.2, 10.4 | -0.18, 0.02, 0 |
| `rear_window` | ext | 1 | 0.31, 1.57, 0 | 0.41, 0.51, 0.84 | 0, 0.04, 0.03 |
| `refuel_handle` | ext | 1 | 2.76, 1.5, 0 | 0.17, 0.06, 0.79 | 0, 0.03, 0 |
| `refuel_step` | ext | 2 | 2.15, 0.87, 0 | 0.14, 0.1, 1.68 | 0.09, 0.01, 0 |
| `registration_marks` | ext | 2 | -0.52, 0.95, 0 | 1.02, 0.23, 0.91 | 0.03, 0, 0 |
| `rocker_box_cover` | int | 1 | 3.38, 1.43, 0 | 0.52, 0.05, 0.94 | 0, 0, -0.14 |
| `rudder` | ext | 2 | -3.45, 1.54, 0 | 1.25, 1.53, 0.09 | 0, 0.04, 0.08 |
| `rudder_pedals` | int | 1 | 2.71, 0.8, 0 | 0.12, 0.16, 0.81 | 0, -0.02, -0.02 |
| `safety_belts` | int | 1 | 1.61, 1.2, 0 | 0.18, 0.54, 0.92 | 0, 0.05, 0 |
| `seat_height_crank` | int | 2 | 1.95, 0.73, 0.18 | 0.1, 0.08, 0.58 | 0, 0.05, -0.02 |
| `seat_position_handle` | int | 2 | 1.96, 0.7, 0 | 0.1, 0.07, 0.74 | 0, 0.05, -0.02 |
| `seat_rail_stop` | int | 1 | 1.79, 0.65, 0 | 0.68, 0.06, 0.58 | 0, 0.07, 0 |
| `seat_recline_lever` | int | 2 | 1.51, 0.73, 0 | 0.91, 0.1, 0.58 | 0, 0.05, -0.02 |
| `seats_rails` | int | 1 | 1.79, 0.65, 0 | 0.7, 0.03, 0.55 | 0, 0.05, 0 |
| `shimmy_damper` | ext | 1 | 3.14, 0.49, 0.07 | 0.18, 0.08, 0.03 | 0.01, -0.04, -0.05 |
| `spark_plug` | int | 1 | 3.38, 1.37, 0 | 0.41, 0.1, 0.84 | 0, 0, -0.14 |
| `spinner` | ext | 1 | 4.01, 1.37, 0 | 0.4, 0.26, 0.26 | 0, 0, -0.29 |
| `spinner_bulkhead` | ext | 1 | 3.81, 1.37, 0 | 0.04, 0.27, 0.27 | 0, 0.04, -0.29 |
| `stabilizer_tip` | ext | 1 | -2.71, 0.88, 0 | 0.19, 0.07, 3.45 | 0, 0, 0.01 |
| `stall_warning_inlet` | ext | 2 | 2.18, 1.96, -2.37 | 0.04, 0.02, 0.09 | -0.18, 0.01, -0.02 |
| `standby_indicator` | int | 5 | 2.48, 1.16, 0 | 0.02, 0.09, 0.08 | 0, 0.03, 0.06 |
| `starter_motor` | int | 1 | 3.68, 1.24, 0.08 | 0.16, 0.09, 0.09 | 0, 0, -0.14 |
| `static_port` | ext | 2 | 2.66, 1.11, -0.53 | 0.05, 0.05, 0.01 | -0.04, -0.04, 0 |
| `steering_bungee` | int | 1 | 2.89, 0.69, 0 | 0.28, 0.08, 0.41 | 0, -0.02, -0.04 |
| `strainer_drain` | int | 2 | 2.95, 0.67, -0.15 | 0.04, 0.19, 0.11 | 0, -0.03, 0 |
| `stringer` | int | 1 | -1.69, 0.91, -0.03 | 3.2, 0.7, 0.79 | 0 |
| `strobe_lights` | ext | 2 | 1.9, 2.07, 0 | 0.03, 0.03, 11 | -0.21, 0.05, 0 |
| `strut_fairing_lower` | ext | 1 | 2.18, 0.69, 0 | 0.24, 0.18, 1.3 | 0.09, -0.05, 0 |
| `strut_fairing_upper` | ext | 1 | 1.91, 1.87, 0 | 0.2, 0.11, 5.27 | 0.09, -0.04, 0 |
| `sun_visor` | int | 2 | 2.16, 1.76, 0 | 0.06, 0.17, 0.63 | 0, 0.01, -0.02 |
| `tach_drive` | int | 1 | 2.95, 1.39, 0.06 | 0.05, 0.03, 0.03 | 0, 0, -0.14 |
| `tail_tiedown_ring` | ext | 1 | -2.87, 0.63, 0 | 0.06, 0.06, 0.04 | 0, -0.02, 0 |
| `tailcone_bulkhead` | int | 1 | -1.76, 0.89, 0 | 2.27, 0.62, 0.72 | 0 |
| `tailpipe` | ext | 1 | 3.19, 0.7, 0.19 | 0.18, 0.28, 0.06 | 0.01, -0.02, -0.02 |
| `throttle_control` | int | 3 | 2.45, 1.09, -0.01 | 0.09, 0.04, 0.04 | 0, 0, 0.06 |
| `tire_valve` | int | 4 | 1.59, 0.16, 0 | 0.01, 0.01, 2.75 | 0.03, -0.09, 0 |
| `torque_links` | ext | 2 | 3.05, 0.45, 0 | 0.1, 0.09, 0.07 | 0, -0.05, 0 |
| `tow_bar_pins` | ext | 2 | 3.12, 0.41, 0 | 0.12, 0.07, 0.12 | 0, -0.07, -0.06 |
| `transponder_antenna` | ext | 1 | 0.76, 0.45, 0 | 0.13, 0.09, 0.05 | 0, -0.02, 0 |
| `trim_wheel_indicator` | int | 1 | 2.3, 0.88, 0 | 0.14, 0.14, 0.02 | 0, 0.04, 0 |
| `turnbuckle` | int | 3 | 0.45, 1.37, 0 | 2.21, 1.32, 4.82 | -0.18, 0.02, 0 |
| `valves` | int | 1 | 3.38, 1.4, 0 | 0.47, 0.01, 0.92 | 0, 0, -0.14 |
| `vertical_stabilizer` | ext | 1 | -2.96, 1.58, 0 | 1.35, 1.25, 0.12 | 0, 0.04, 0.05 |
| `wheel_bearing` | int | 2 | 1.54, 0.22, 0 | 0.06, 0.06, 2.71 | 0.04, -0.09, 0 |
| `wheel_fairing` | ext | 1 | 1.45, 0.3, 0 | 0.9, 0.33, 2.8 | 0, -0.04, 0 |
| `wheel_half` | int | 2 | 1.54, 0.22, 0 | 0.24, 0.24, 2.7 | 0.05, -0.09, 0 |
| `window_latch` | int | 4 | 1.63, 1.29, 0 | 0.17, 0.07, 1.07 | 0.02, 0, 0 |
| `windshield` | ext | 1 | 2.44, 1.68, 0 | 0.47, 0.46, 1.01 | 0, 0.03, -0.03 |
| `windshield_retainer` | ext | 2 | 2.55, 1.51, 0 | 0.34, 0.14, 1 | 0, 0.05, -0.05 |
| `wing_flaps` | ext | 2 | 0.76, 1.97, 0 | 0.36, 0.15, 5.16 | 0.18, 0.01, 0.04 |
| `wing_inspection_plate` | ext | 2 | 1.45, 1.96, 0 | 0.24, 0.13, 9.71 | -0.18, -0.01, 0 |
| `wing_rib` | int | 2 | 1.58, 2.02, 0 | 1.16, 0.26, 10.01 | -0.18, 0.02, 0 |
| `wing_root_fairing` | ext | 2 | 1.39, 1.97, 0 | 1.65, 0.21, 1.2 | -0.18, 0.05, 0 |
| `wing_skin` | ext | 2 | 1.39, 2.01, 0 | 1.63, 0.29, 10.56 | -0.18, 0.02, 0 |
| `wing_strut` | ext | 2 | 2.05, 1.31, 0 | 0.48, 1.33, 5.2 | -0.09, -0.01, 0 |
| `wing_tiedown_ring` | ext | 2 | 1.76, 1.89, 0 | 0.06, 0.08, 5.39 | -0.18, 0, 0 |
| `wingtip` | ext | 2 | 1.53, 2.09, 0 | 1.13, 0.14, 10.9 | -0.21, 0.02, 0 |
