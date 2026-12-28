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
| `accessory_housing` | int | 1 | 3.01, 1.4, 0 | 0.1, 0.3, 0.23 | 0, 0, -0.14 |
| `ahrs_unit` | int | 2 | -0.53, 0.8, 0.27 | 0.16, 0.09, 0.24 | 0.01, 0.02, 0 |
| `aileron` | ext | 2 | 0.92, 2.05, 0 | 0.67, 0.16, 10.49 | 0.2, 0.02, 0.04 |
| `aileron_balance_cable` | int | 5 | 1.14, 2, 0 | 0.05, 0.1, 7.57 | -0.18, 0.06, 0 |
| `aileron_cable` | int | 4 | 1.35, 1.33, -0.04 | 0.37, 1.46, 7.49 | -0.18, 0.06, 0 |
| `aileron_hinge` | ext | 2 | 1.04, 2.09, 0 | 0.4, 0.09, 10 | -0.2, 0.05, 0.04 |
| `aileron_hinge_pin` | int | 2 | 1.04, 2.09, 0 | 0.32, 0.07, 10.03 | 0.23, 0.05, 0.04 |
| `aileron_pushrod` | ext | 2 | 1.07, 2.02, 0 | 0.18, 0.08, 7.73 | -0.2, 0, 0.04 |
| `air_box` | int | 1 | 3.55, 1.1, 0 | 0.15, 0.13, 0.22 | 0 |
| `air_data_computer` | int | 2 | 2.62, 1.32, 0.1 | 0.11, 0.1, 0.06 | 0, 0, 0.01 |
| `air_filter_element` | int | 1 | 3.64, 1.12, 0 | 0.02, 0.07, 0.19 | 0, 0, -0.02 |
| `air_filter_frame` | int | 1 | 3.64, 1.12, 0 | 0.03, 0.08, 0.2 | 0, -0.01, -0.01 |
| `alternate_air_door` | int | 1 | 3.49, 1.08, 0.08 | 0.01, 0.08, 0.05 | 0 |
| `alternate_air_spring` | int | 1 | 3.48, 1.1, 0.07 | 0.01, 0.04, 0.03 | 0, 0, 0.01 |
| `alternate_static_knob` | int | 3 | 2.49, 1.11, -0.05 | 0.05, 0.03, 0.02 | -0.02, -0.04, 0.02 |
| `alternate_static_valve` | int | 2 | 2.56, 1.12, -0.05 | 0.08, 0.04, 0.02 | -0.02, -0.03, 0 |
| `alternator_bearing` | int | 2 | 3.72, 1.28, -0.12 | 0.01, 0.03, 0.03 | 0, 0, -0.16 |
| `alternator_belt` | int | 1 | 3.73, 1.33, -0.05 | 0.07, 0.21, 0.24 | 0, 0, -0.14 |
| `alternator_bracket` | int | 2 | 3.69, 1.24, -0.07 | 0.06, 0.05, 0.06 | 0, -0.02, -0.14 |
| `alternator_brushes` | int | 2 | 3.68, 1.29, -0.12 | 0.01, 0.03, 0.02 | 0, 0, -0.12 |
| `alternator_control_unit` | int | 1 | 2.91, 1.13, -0.3 | 0.04, 0.1, 0.12 | 0 |
| `alternator_diodes` | int | 2 | 3.68, 1.28, -0.12 | 0.01, 0.06, 0.07 | 0, 0, -0.12 |
| `alternator_fan` | int | 2 | 3.74, 1.28, -0.12 | 0.02, 0.09, 0.09 | 0, 0, -0.16 |
| `alternator_housing` | int | 1 | 3.7, 1.29, -0.12 | 0.06, 0.14, 0.1 | -0.03, -0.01, -0.14 |
| `alternator_pulley` | int | 2 | 3.76, 1.28, -0.12 | 0.02, 0.07, 0.07 | 0, 0, -0.17 |
| `alternator_rotor` | int | 2 | 3.72, 1.28, -0.12 | 0.09, 0.07, 0.07 | 0, 0, -0.16 |
| `alternator_stator` | int | 2 | 3.7, 1.28, -0.12 | 0.03, 0.1, 0.1 | 0, 0, -0.13 |
| `alternator_tension_arm` | int | 2 | 3.7, 1.34, -0.11 | 0.06, 0.03, 0.08 | -0.01, 0.02, -0.14 |
| `antenna_gasket` | int | 1 | 1.27, 2.03, 0.47 | 0.12, 0.02, 0.07 | 0.18, 0.04, 0.01 |
| `ap_disconnect` | int | 2 | 2.34, 1.25, -0.37 | 0.01, 0.01, 0.01 | 0, 0.04, 0.05 |
| `audio_panel` | int | 4 | 2.48, 1.32, -0.04 | 0.02, 0.22, 0.04 | 0, 0.01, 0.06 |
| `aux_fuel_pump` | int | 1 | 2.63, 0.57, 0.12 | 0.14, 0.09, 0.1 | 0 |
| `aux_pump_motor` | int | 2 | 2.62, 0.56, 0.12 | 0.09, 0.05, 0.05 | 0, 0, 0.02 |
| `aux_pump_vanes` | int | 2 | 2.67, 0.56, 0.12 | 0.03, 0.04, 0.04 | 0, 0, -0.02 |
| `avionics_rack` | int | 2 | -0.33, 0.85, 0 | 0.58, 0.21, 0.88 | 0, -0.01, -0.02 |
| `axle_attach_bolt` | int | 2 | 1.54, 0.22, 0 | 0.07, 0.07, 2.38 | -0.07, -0.09, 0 |
| `axle_nut` | int | 2 | 1.54, 0.22, 0 | 0.05, 0.06, 2.76 | 0.06, -0.09, 0 |
| `baffle_seal` | int | 2 | 3.36, 1.49, 0 | 0.59, 0.1, 0.72 | 0, 0.13, -0.04 |
| `baggage_aft_wall` | int | 3 | 0.06, 0.95, 0 | 0.01, 0.65, 0.88 | 0, 0.05, -0.01 |
| `baggage_compartment` | int | 1 | 0.25, 0.9, 0 | 0.52, 0.5, 0.64 | 0, 0.04, 0.02 |
| `baggage_door` | ext | 3 | 0.4, 0.89, -0.47 | 0.44, 0.59, 0.15 | -0.04, 0, 0 |
| `baggage_door_hinge` | ext | 1 | 0.62, 0.9, -0.52 | 0.07, 0.44, 0.06 | -0.05, 0, -0.01 |
| `baggage_door_latch` | ext | 2 | 0.26, 0.81, -0.49 | 0.09, 0.05, 0.02 | -0.06, 0, 0 |
| `baggage_door_seal` | int | 1 | 0.4, 0.9, -0.46 | 0.44, 0.58, 0.13 | -0.02, 0, 0 |
| `baggage_floor` | int | 2 | 0.43, 0.66, 0 | 0.74, 0.09, 0.92 | 0, 0.07, 0.02 |
| `baggage_net` | int | 1 | 0.29, 0.91, 0 | 0.61, 0.5, 0.84 | 0, 0.07, 0.02 |
| `baggage_tiedown_ring` | int | 2 | 0.37, 0.94, 0 | 0.46, 0.67, 0.86 | -0.01, 0.05, 0.02 |
| `battery` | int | 1 | 2.98, 1.35, -0.3 | 0.18, 0.14, 0.11 | 0.02, 0.05, -0.04 |
| `battery_box` | int | 2 | 2.98, 1.35, -0.3 | 0.19, 0.17, 0.15 | 0, 0.05, -0.06 |
| `battery_cable` | int | 3 | 3, 1.24, -0.3 | 0.22, 0.35, 0.22 | 0.02, 0.05, -0.06 |
| `battery_cell` | int | 4 | 3.05, 1.33, -0.32 | 0.03, 0.1, 0.05 | 0, 0.06, -0.07 |
| `battery_relay` | int | 2 | 2.91, 1.07, -0.29 | 0.04, 0.06, 0.04 | 0, 0, -0.03 |
| `battery_terminal` | int | 4 | 3.05, 1.41, -0.3 | 0.03, 0.01, 0.09 | 0.02, 0.06, -0.05 |
| `battery_vent_tube` | int | 3 | 3.07, 1.33, -0.3 | 0.09, 0.18, 0.02 | 0.02, 0.05, -0.05 |
| `beacon_lamp` | int | 3 | -3.58, 2.31, 0 | 0.05, 0.09, 0.05 | 0, 0.11, 0.05 |
| `beacon_lens` | int | 1 | -3.58, 2.34, 0 | 0.06, 0.07, 0.06 | 0, 0.1, 0.05 |
| `beacon_light` | ext | 1 | -3.58, 2.33, 0 | 0.07, 0.07, 0.07 | 0, 0.09, 0.05 |
| `bearing_cup` | int | 2 | 1.54, 0.22, 0 | 0.06, 0.06, 2.71 | 0.04, -0.09, 0 |
| `bellcrank` | int | 2 | 1.19, 2.05, 0 | 0.15, 0.07, 7.72 | -0.18, 0.02, 0 |
| `belt_anchor` | int | 5 | 1.52, 0.81, -0.47 | 0.08, 0.12, 0.07 | -0.03, 0.06, 0 |
| `belt_buckle` | int | 4 | 1.6, 0.89, 0 | 0.19, 0.14, 1.01 | 0, 0.08, 0 |
| `brake_back_plate` | int | 2 | 1.61, 0.25, 0 | 0.08, 0.15, 2.43 | 0.01, -0.05, -0.04 |
| `brake_bleeder` | int | 4 | 1.63, 0.19, 0 | 0.01, 0.03, 2.32 | 0, -0.06, -0.04 |
| `brake_caliper` | int | 1 | 1.61, 0.25, 0 | 0.08, 0.14, 2.42 | 0, -0.05, -0.04 |
| `brake_disc` | int | 2 | 1.54, 0.22, 0 | 0.17, 0.17, 2.48 | -0.04, -0.06, 0 |
| `brake_fluid_filler` | int | 2 | 2.67, 0.93, -0.27 | 0.02, 0.03, 0.2 | 0, 0, -0.02 |
| `brake_hose` | int | 4 | 1.55, 0.29, 0 | 0.17, 0.15, 2.31 | 0, -0.1, 0.02 |
| `brake_line` | int | 1 | 1.47, 0.44, 0 | 0.02, 0.19, 2.06 | 0, -0.08, 0.02 |
| `brake_lining` | int | 1 | 1.59, 0.24, 0 | 0.05, 0.12, 2.41 | 0, -0.08, -0.03 |
| `brake_master_cylinder` | int | 1 | 2.69, 0.88, -0.27 | 0.08, 0.12, 0.21 | 0, -0.01, -0.02 |
| `brake_piston` | int | 2 | 1.61, 0.25, 0 | 0.03, 0.03, 2.35 | 0.01, -0.05, -0.04 |
| `brake_piston_seal` | int | 2 | 1.61, 0.25, 0 | 0.04, 0.04, 2.33 | 0.01, -0.05, -0.04 |
| `brake_torque_plate` | int | 2 | 1.54, 0.23, 0 | 0.12, 0.12, 2.37 | -0.04, -0.06, 0 |
| `breaker_bimetal` | int | 4 | 2.51, 1.1, -0.35 | 0.03, 0.01, 0.01 | 0, 0, 0.08 |
| `breaker_points` | int | 2 | 2.91, 1.46, -0.08 | 0.01, 0.02, 0.03 | 0, 0, -0.13 |
| `breather_hose` | int | 2 | 3.01, 1.17, -0.1 | 0.11, 0.58, 0.1 | -0.03, 0.08, -0.01 |
| `breather_tube` | ext | 2 | 2.99, 0.71, -0.06 | 0.13, 0.36, 0.02 | 0, 0.08, -0.02 |
| `bus_bar` | int | 2 | 2.56, 1.07, -0.25 | 0.04, 0.06, 0.28 | 0, -0.01, 0.01 |
| `cabin_air_inlet` | ext | 4 | 2.21, 1.95, 0 | 0.02, 0.04, 1.61 | -0.18, 0.02, -0.02 |
| `cabin_door` | ext | 8 | 1.63, 1.19, 0 | 0.9, 1.02, 1.12 | -0.04, 0, 0 |
| `cabin_heat_air_controls` | int | 1 | 2.49, 1.14, 0.09 | 0.04, 0.02, 0.08 | 0 |
| `cabin_heat_cable` | int | 2 | 2.7, 1.04, 0.18 | 0.38, 0.23, 0.25 | 0.01, 0.02, 0 |
| `cabin_heat_duct` | int | 4 | 3.09, 0.94, 0 | 0.51, 0.33, 0.91 | 0.01, -0.03, -0.03 |
| `cabin_heat_outlet` | int | 4 | 2.67, 0.73, 0 | 0.39, 0.21, 0.94 | 0, 0.01, 0.02 |
| `cabin_heat_valve` | int | 2 | 2.92, 0.9, 0.23 | 0.09, 0.1, 0.11 | 0.01, 0, -0.03 |
| `cabin_placards` | int | 2 | 2.49, 1.35, 0 | 0, 0.19, 0.81 | 0, 0, 0.05 |
| `cabin_speaker` | int | 2 | 1.69, 1.84, 0 | 0.14, 0.04, 0.13 | 0, -0.02, 0 |
| `cabin_step` | ext | 2 | 1.54, 0.41, 0 | 0.16, 0.1, 1.97 | 0, -0.02, -0.01 |
| `cable_fairlead` | int | 2 | 1.14, 2.01, 2.07 | 0.04, 0.04, 0.01 | 0.19, 0.02, 0 |
| `cable_guard_pin` | int | 2 | 1.18, 1.98, 0.37 | 0.03, 0.01, 0.01 | 0, 0, -0.02 |
| `cable_terminal` | int | 2 | 1.26, 2.05, 3.74 | 0.05, 0.02, 0.08 | 0.16, 0.02, -0.01 |
| `caliper_anchor_bolt` | int | 2 | 1.58, 0.24, 0 | 0.05, 0.09, 2.37 | -0.01, -0.05, -0.04 |
| `cam_lobe` | int | 1 | 3.45, 1.48, 0.01 | 0.08, 0.04, 0.04 | 0, 0.02, -0.14 |
| `camshaft` | int | 1 | 3.35, 1.47, 0 | 0.64, 0.06, 0.06 | 0, 0, -0.14 |
| `camshaft_gear` | int | 1 | 3.02, 1.47, 0 | 0.01, 0.14, 0.14 | 0, 0, -0.11 |
| `carry_through_spar` | int | 1 | 1.48, 1.97, 0 | 0.73, 0.18, 1 | 0, 0.04, 0 |
| `castle_nut` | int | 2 | 1.25, 2.03, 3.78 | 0.02, 0.01, 0.02 | 0.18, 0.01, 0 |
| `center_pedestal` | int | 3 | 2.28, 0.83, 0 | 0.47, 0.43, 0.13 | 0, 0, 0.07 |
| `cht_probe` | int | 2 | 3.38, 1.29, 0 | 0.59, 0.06, 0.66 | 0, -0.02, -0.14 |
| `circuit_breaker` | int | 3 | 2.51, 1.1, -0.35 | 0.05, 0.02, 0.01 | 0, 0, 0.07 |
| `circuit_breaker_panel` | int | 3 | 2.49, 1.08, -0.24 | 0.01, 0.06, 0.29 | 0, 0, 0.06 |
| `clevis_pin` | int | 2 | 1.25, 2.04, 3.77 | 0.02, 0.03, 0.02 | 0.18, 0.04, 0 |
| `coax_cable` | int | 4 | 0.45, 1.41, 0.27 | 1.68, 1.12, 0.4 | 0.18, 0.03, 0.01 |
| `coax_connector` | int | 2 | 1.29, 2, 0.47 | 0.02, 0.06, 0.02 | 0.18, 0.03, 0.01 |
| `column_universal_joint` | int | 2 | 2.73, 1.18, 0 | 0.1, 0.04, 0.58 | 0, 0, 0.02 |
| `com_antenna` | ext | 2 | 1.16, 2.18, 0 | 0.33, 0.32, 1.01 | -0.18, 0.05, 0.01 |
| `compass_card` | int | 5 | 2.51, 1.61, 0 | 0.05, 0.03, 0.04 | 0, 0.03, 0.01 |
| `compass_compensator` | int | 3 | 2.5, 1.58, 0 | 0.02, 0.01, 0.03 | 0, 0.03, 0 |
| `compass_lamp` | int | 5 | 2.52, 1.64, 0 | 0.06, 0.03, 0.02 | 0, 0.04, 0 |
| `compression_ring` | int | 4 | 3.38, 1.37, 0 | 0.53, 0.13, 0.46 | 0.04, 0, -0.14 |
| `connecting_rod` | int | 4 | 3.38, 1.37, 0 | 0.42, 0.15, 0.41 | 0, 0, -0.14 |
| `connector_pin` | int | 4 | 2.59, 1.38, -0.21 | 0.04, 0.02, 0.02 | 0, 0.03, 0.02 |
| `connector_plug` | int | 4 | 2.59, 1.37, -0.2 | 0.06, 0.05, 0.06 | 0, 0.03, 0.02 |
| `control_cable` | int | 1 | 1.37, 0.86, 0.03 | 2.68, 0.63, 0.56 | 0 |
| `control_column` | int | 3 | 2.53, 1.18, 0 | 0.31, 0.06, 0.6 | 0, 0, 0.04 |
| `control_lock` | int | 1 | 2.43, 1.2, -0.29 | 0.1, 0.06, 0.05 | 0, 0, 0.04 |
| `control_wheel` | int | 1 | 2.43, 1.18, 0 | 0.23, 0.15, 0.82 | 0, 0.02, 0.04 |
| `control_wheel_grip` | int | 1 | 2.33, 1.18, 0 | 0.04, 0.06, 0.82 | 0, 0.03, 0.05 |
| `control_wheel_hub` | int | 3 | 2.34, 1.17, 0 | 0.07, 0.12, 0.62 | 0, 0.03, 0.05 |
| `cooling_air_inlet` | ext | 1 | 3.69, 1.38, 0 | 0.06, 0.12, 0.67 | 0, 0.11, -0.07 |
| `cooling_air_outlet` | ext | 2 | 2.95, 0.62, 0 | 0.15, 0.07, 0.43 | 0, 0.09, 0 |
| `cotter_pin` | int | 1 | 1.25, 2.03, 3.77 | 0.03, 0.02, 0.01 | 0.16, 0.02, 0 |
| `courtesy_light` | ext | 4 | 1.33, 1.89, 0 | 0.1, 0.02, 2.65 | -0.18, 0, 0 |
| `courtesy_light_lamp` | int | 6 | 1.32, 1.9, 0 | 0.07, 0.02, 2.66 | 0.18, -0.02, 0 |
| `cowl_fastener` | ext | 4 | 3.18, 1.1, 0 | 0.56, 0.93, 1.06 | 0.01, 0.12, -0.04 |
| `cowl_lower` | ext | 1 | 3.26, 0.92, 0 | 0.77, 0.64, 1.06 | 0, 0.07, -0.05 |
| `cowl_screw` | ext | 2 | 3.63, 1.36, 0.4 | 0.02, 0.04, 0.03 | 0.01, 0.17, -0.04 |
| `cowl_upper` | ext | 1 | 3.26, 1.32, 0 | 0.76, 0.48, 1.06 | 0, 0.17, -0.04 |
| `cowling_baffling` | ext | 4 | 3.34, 1.08, 0 | 0.94, 0.97, 1.06 | 0, 0.11, -0.04 |
| `crankcase` | int | 1 | 3.4, 1.38, 0 | 0.68, 0.31, 0.26 | 0, 0, -0.14 |
| `crankcase_half` | int | 1 | 3.4, 1.38, 0.07 | 0.68, 0.31, 0.13 | 0.07, 0, -0.14 |
| `crankcase_through_bolt` | int | 1 | 3.38, 1.37, 0 | 0.56, 0.17, 0.28 | 0.05, 0, -0.14 |
| `crankshaft` | int | 1 | 3.38, 1.37, 0 | 0.81, 0.13, 0.11 | 0, 0, -0.14 |
| `crankshaft_flange` | int | 1 | 3.77, 1.37, 0 | 0.03, 0.11, 0.11 | 0, 0, -0.18 |
| `crankshaft_gear` | int | 1 | 3.01, 1.37, 0 | 0.03, 0.07, 0.07 | 0, 0, -0.12 |
| `crankshaft_oil_seal` | int | 1 | 3.73, 1.37, 0 | 0.01, 0.09, 0.09 | 0, 0, -0.17 |
| `current_sensor` | int | 2 | 2.9, 1.14, -0.24 | 0.03, 0.07, 0.01 | 0.01, 0.01, -0.02 |
| `cushion_clamp` | int | 2 | 2.9, 1.12, -0.21 | 0.03, 0.04, 0.02 | 0, 0, -0.01 |
| `cylinder_assembly` | int | 1 | 3.38, 1.36, 0 | 0.59, 0.2, 0.85 | 0, 0, -0.14 |
| `cylinder_barrel` | int | 1 | 3.45, 1.37, 0.2 | 0.18, 0.18, 0.19 | 0, -0.02, -0.14 |
| `cylinder_base_nut` | int | 1 | 3.45, 1.37, 0.13 | 0.16, 0.16, 0.01 | 0.02, 0, -0.14 |
| `cylinder_fins` | int | 2 | 3.45, 1.37, 0.26 | 0.19, 0.18, 0.25 | 0, 0.04, -0.14 |
| `cylinder_head` | int | 1 | 3.45, 1.36, 0.35 | 0.19, 0.2, 0.16 | 0.02, 0, -0.14 |
| `data_plate` | ext | 2 | -1.91, 0.91, -0.23 | 0.11, 0.07, 0.03 | -0.02, 0, 0 |
| `defroster_outlets` | int | 1 | 2.61, 1.48, 0 | 0.04, 0.06, 0.56 | 0 |
| `dimmer_knobs` | int | 2 | 2.48, 1.16, -0.22 | 0.02, 0.07, 0.06 | 0, 0, 0.05 |
| `dipstick_blade` | int | 2 | 3.08, 1.31, 0.13 | 0.04, 0.31, 0.22 | 0.03, 0.04, -0.14 |
| `disc_brake` | int | 1 | 1.62, 0.27, 0 | 0.06, 0.1, 2.42 | 0, -0.06, 0 |
| `display_backlight` | int | 4 | 2.5, 1.33, -0.24 | 0.01, 0.17, 0.23 | 0, 0.05, 0.09 |
| `display_card_slot` | int | 5 | 2.5, 1.33, 0.29 | 0.03, 0.07, 0 | 0, 0.04, 0.07 |
| `display_softkey` | int | 5 | 2.49, 1.23, -0.25 | 0.01, 0.01, 0.02 | 0, 0.04, 0.07 |
| `distributor_block` | int | 2 | 2.91, 1.49, -0.08 | 0.01, 0.03, 0.04 | 0, 0.01, -0.12 |
| `distributor_gear` | int | 2 | 2.92, 1.49, -0.08 | 0.02, 0.03, 0.03 | 0, 0, -0.12 |
| `divider_diaphragm` | int | 2 | 3.38, 1.54, 0 | 0.05, 0.01, 0.05 | 0, 0.02, -0.14 |
| `divider_fuel_hose` | int | 2 | 3.43, 1.31, -0.1 | 0.12, 0.44, 0.13 | -0.02, 0, -0.14 |
| `divider_plunger` | int | 2 | 3.38, 1.53, 0 | 0.02, 0.02, 0.02 | 0, 0.01, -0.14 |
| `dome_light` | int | 3 | 1.09, 1.87, 0 | 0.13, 0.09, 0.08 | 0, -0.02, 0 |
| `door_handle_exterior` | ext | 4 | 1.39, 1.23, 0 | 0.19, 0.06, 1.13 | 0.07, 0, 0 |
| `door_handle_interior` | int | 6 | 1.71, 1.13, 0 | 0.44, 0.16, 1.07 | 0.02, 0.01, 0 |
| `door_hinge` | ext | 4 | 2.08, 1.04, 0 | 0.1, 0.44, 1.14 | 0.07, 0, -0.01 |
| `door_hinge_pin` | ext | 2 | 2.08, 1.04, 0 | 0.01, 0.46, 1.13 | 0.07, 0.02, -0.01 |
| `door_inner_pan` | int | 2 | 1.63, 1.19, 0 | 0.86, 0.97, 1.1 | 0.02, 0, 0 |
| `door_latch_bolt` | int | 4 | 1.25, 1.19, 0 | 0.16, 0.07, 1.1 | 0.03, 0, -0.01 |
| `door_lock_cylinder` | ext | 2 | 1.36, 1.16, -0.55 | 0.03, 0.05, 0.02 | -0.06, 0, 0 |
| `door_post` | int | 1 | 1.66, 1.19, 0 | 1.07, 1.39, 1.1 | 0, -0.06, 0 |
| `door_seal` | ext | 2 | 1.63, 1.19, 0 | 0.91, 1.02, 1.12 | 0.07, 0, 0 |
| `door_sill` | int | 4 | 1.65, 0.66, 0 | 0.94, 0.06, 1.04 | 0.02, -0.03, 0 |
| `door_skin` | int | 4 | 1.63, 0.99, 0 | 0.89, 0.61, 1.12 | 0.07, 0, 0 |
| `door_stop` | int | 4 | 2, 1, 0 | 0.28, 0.06, 1.07 | 0.01, 0.01, 0 |
| `door_striker_plate` | int | 4 | 1.18, 1.19, 0 | 0.01, 0.08, 1.11 | 0.04, 0, 0.01 |
| `door_window` | ext | 2 | 1.63, 1.5, 0 | 0.89, 0.39, 1.11 | -0.08, 0, 0 |
| `dorsal_fin` | ext | 1 | -1.32, 1.32, 0 | 2.76, 0.79, 0.08 | 0, 0.07, 0.03 |
| `egt_probe` | int | 4 | 3.41, 1.22, 0 | 0.51, 0.03, 0.66 | 0.01, 0, -0.01 |
| `electric_trim_switch` | int | 1 | 2.33, 1.24, -0.37 | 0.02, 0.01, 0.03 | 0, 0.04, 0.05 |
| `elevator` | ext | 1 | -3.2, 0.88, 0 | 0.48, 0.08, 3.01 | 0, 0, 0.08 |
| `elevator_cable` | int | 2 | -1.43, 0.76, -0.05 | 2.92, 0.4, 0.02 | 0, -0.04, 0 |
| `elevator_stop_bolt` | int | 2 | -2.96, 0.81, -0.06 | 0.16, 0.04, 0.03 | 0, -0.03, 0.05 |
| `elt` | int | 1 | -0.61, 1, 0 | 0.18, 0.1, 0.1 | 0, 0.05, 0 |
| `elt_antenna` | ext | 1 | -0.24, 1.38, 0.18 | 0.2, 0.26, 0.08 | 0, 0.02, 0 |
| `elt_battery` | int | 5 | -0.65, 0.98, 0 | 0.08, 0.06, 0.08 | 0.01, 0.07, 0 |
| `elt_g_switch` | int | 4 | -0.56, 0.96, 0 | 0.06, 0.03, 0.03 | 0.01, 0.07, 0 |
| `elt_remote_switch` | int | 4 | 2.5, 1.38, 0.34 | 0.03, 0.03, 0.03 | 0, 0.05, 0.02 |
| `elt_tray` | int | 3 | -0.61, 1, 0 | 0.19, 0.11, 0.14 | 0, 0.05, -0.03 |
| `engine_airframe_unit` | int | 2 | 2.62, 1.32, 0.22 | 0.12, 0.16, 0.06 | 0.01, 0, 0 |
| `engine_data_plate` | int | 3 | 3.15, 1.17, 0.1 | 0.07, 0.05, 0 | 0.01, -0.04, -0.14 |
| `engine_fuel_pump` | int | 1 | 2.94, 1.29, -0.08 | 0.06, 0.08, 0.08 | 0, 0, -0.14 |
| `engine_lifting_eye` | int | 1 | 3.37, 1.53, 0.01 | 0.26, 0.03, 0 | 0.01, 0.01, -0.14 |
| `engine_mount` | int | 1 | 2.97, 1.28, 0 | 0.17, 0.48, 0.45 | 0, 0, -0.07 |
| `engine_mount_bolt` | int | 2 | 3.05, 1.37, 0 | 0.06, 0.25, 0.27 | 0, 0, -0.05 |
| `engine_mount_isolator` | int | 4 | 3.04, 1.37, 0 | 0.04, 0.26, 0.29 | 0.01, 0, -0.07 |
| `engine_pump_diaphragm` | int | 2 | 2.94, 1.28, -0.08 | 0.06, 0.04, 0.06 | -0.01, 0.01, -0.14 |
| `engine_pump_drain_line` | int | 1 | 2.92, 0.92, -0.12 | 0.06, 0.72, 0.07 | -0.02, 0, -0.15 |
| `engine_pump_valves` | int | 2 | 2.94, 1.31, -0.08 | 0.02, 0.02, 0.04 | -0.01, 0.02, -0.14 |
| `exhaust_clamp` | int | 2 | 3.37, 1, 0 | 0.28, 0.06, 0.21 | 0.01, 0.01, 0 |
| `exhaust_flange` | int | 4 | 3.38, 1.25, 0 | 0.47, 0.01, 0.64 | 0.01, -0.01, 0 |
| `exhaust_gasket` | int | 2 | 3.38, 1.26, 0 | 0.47, 0, 0.64 | 0, -0.01, -0.01 |
| `exhaust_port` | int | 2 | 3.45, 1.33, 0.31 | 0.09, 0.17, 0.07 | 0, -0.02, -0.14 |
| `exhaust_riser` | int | 1 | 3.38, 1.12, 0 | 0.44, 0.28, 0.63 | 0 |
| `exhaust_valve` | int | 1 | 3.48, 1.4, 0.36 | 0.04, 0.04, 0.13 | -0.02, 0, -0.14 |
| `external_power_receptacle` | ext | 1 | 3.08, 0.98, -0.51 | 0.09, 0.07, 0.02 | -0.04, 0, 0 |
| `external_power_relay` | int | 2 | 2.91, 1.07, -0.35 | 0.04, 0.06, 0.04 | -0.01, 0, -0.02 |
| `extinguisher_bracket` | int | 2 | 1.75, 0.67, -0.01 | 0.2, 0.09, 0.1 | 0, 0.05, 0.08 |
| `extinguisher_gauge` | int | 5 | 1.91, 0.67, 0 | 0.02, 0.03, 0.03 | 0, 0.06, 0.04 |
| `fairing_bracket` | int | 4 | 1.48, 0.24, 0 | 0.2, 0.14, 2.4 | -0.02, -0.03, 0.03 |
| `fin_attach_bolt` | int | 1 | -2.85, 0.93, 0 | 0.06, 0.02, 0.05 | 0, 0.05, 0.05 |
| `fin_rib` | int | 1 | -2.96, 1.58, 0 | 1.17, 0.86, 0.1 | -0.04, 0.04, 0.05 |
| `fin_skin` | int | 1 | -2.98, 1.58, 0 | 1.31, 1.09, 0.12 | 0, 0.08, 0.01 |
| `fin_spar` | int | 1 | -3.21, 1.53, 0 | 0.82, 1.19, 0.09 | 0.04, 0.04, 0.05 |
| `fin_tip` | ext | 1 | -3.41, 2.25, 0 | 0.42, 0.1, 0.08 | 0, 0.04, 0.01 |
| `fire_extinguisher` | int | 3 | 1.78, 0.7, 0 | 0.28, 0.13, 0.08 | 0, 0.05, 0.05 |
| `firewall` | int | 1 | 2.89, 1.08, 0 | 0, 0.87, 0.94 | 0, 0, -0.02 |
| `firewall_fuel_hose` | int | 2 | 2.98, 1.07, -0.21 | 0.1, 0.5, 0.2 | -0.02, 0, -0.01 |
| `firewall_seal` | int | 1 | 2.88, 1.12, -0.2 | 0.03, 0.04, 0.04 | 0, 0, -0.01 |
| `firewall_stiffener` | int | 1 | 2.89, 1.15, 0 | 0.01, 0.55, 0.22 | 0, 0, -0.05 |
| `flap_bellcrank` | int | 4 | 1.04, 1.96, 0 | 0.15, 0.08, 3.23 | -0.18, -0.02, 0.04 |
| `flap_cable` | int | 6 | 1.04, 1.95, 0 | 0.15, 0.04, 3.06 | -0.18, 0.05, 0.04 |
| `flap_follow_up_cable` | int | 2 | 1.8, 1.48, -0.17 | 1.68, 1, 0.65 | 0, 0.03, 0 |
| `flap_jackscrew` | int | 2 | 0.97, 1.99, 1.71 | 0.03, 0.03, 0.39 | 0.18, -0.04, 0.04 |
| `flap_motor` | int | 3 | 1.03, 2, 1.93 | 0.15, 0.06, 0.1 | 0.18, -0.02, 0.04 |
| `flap_switch_indicator` | int | 1 | 2.49, 1.16, 0.08 | 0.03, 0.06, 0.03 | 0 |
| `floor_panel` | int | 4 | 1.71, 0.62, 0 | 1.79, 0, 0.89 | 0, 0.04, 0 |
| `friction_lock` | int | 1 | 2.48, 1.09, -0.01 | 0.02, 0.04, 0.04 | -0.01, 0, 0.07 |
| `front_passenger_seat` | int | 1 | 1.67, 1.06, 0.26 | 0.6, 0.8, 0.45 | 0.09, 0.05, 0 |
| `front_spar` | int | 2 | 1.82, 2.01, 0 | 0.07, 0.27, 10.4 | -0.18, 0.02, 0 |
| `fuel_air_control_unit` | int | 1 | 3.43, 1.1, 0 | 0.1, 0.09, 0.12 | 0, 0, -0.14 |
| `fuel_cap_gasket` | int | 2 | 1.8, 2.06, 0 | 0.07, 0, 1.83 | -0.18, 0.08, 0 |
| `fuel_cap_placard` | ext | 4 | 1.71, 2.07, 0 | 0.07, 0.01, 1.89 | -0.18, 0.12, 0 |
| `fuel_cap_vent_valve` | int | 4 | 1.8, 2.05, 0 | 0.03, 0.02, 1.79 | -0.18, 0.07, 0 |
| `fuel_distribution_valve` | int | 1 | 3.38, 1.53, 0 | 0.09, 0.03, 0.06 | 0, 0, -0.14 |
| `fuel_filler_cap` | ext | 2 | 1.8, 2.07, 0 | 0.08, 0.03, 1.84 | -0.18, 0.1, 0 |
| `fuel_flow_sensor` | int | 2 | 3.44, 1.41, -0.15 | 0.04, 0.08, 0.03 | -0.01, 0.02, -0.14 |
| `fuel_injection_nozzle` | int | 1 | 3.31, 1.44, 0 | 0.44, 0.04, 0.64 | 0, 0, -0.14 |
| `fuel_pump_switch` | int | 3 | 2.5, 1.14, -0.18 | 0.06, 0.03, 0.01 | 0, 0, 0.05 |
| `fuel_quantity_sender` | int | 4 | 1.67, 2.04, 0 | 0.07, 0.07, 2.57 | -0.18, 0.11, 0 |
| `fuel_reservoir_tank` | int | 1 | 1.97, 0.56, 0 | 0.21, 0.08, 0.15 | 0 |
| `fuel_return_line` | int | 2 | 2.68, 0.81, 0.08 | 1.41, 0.56, 0.27 | 0.01, -0.02, 0 |
| `fuel_sampler_drain` | ext | 3 | 2.21, 1.23, 0 | 1.5, 1.3, 1.83 | -0.18, -0.01, 0 |
| `fuel_selector_drain` | int | 2 | 2.14, 0.54, 0 | 0.04, 0.19, 0.04 | 0, 0.01, 0 |
| `fuel_selector_handle` | int | 3 | 2.13, 0.68, 0 | 0.12, 0.04, 0.12 | 0, 0.06, 0 |
| `fuel_selector_valve` | int | 1 | 2.13, 0.66, 0 | 0.09, 0.04, 0.1 | 0, 0.04, 0 |
| `fuel_shutoff_knob` | int | 3 | 2.22, 0.79, 0.04 | 0.08, 0.06, 0.03 | 0, 0, 0.02 |
| `fuel_shutoff_valve` | int | 1 | 2.76, 0.6, 0.06 | 0.08, 0.06, 0.04 | 0 |
| `fuel_strainer` | int | 1 | 2.93, 0.81, -0.2 | 0.09, 0.09, 0.09 | 0 |
| `fuel_tank` | int | 3 | 2.34, 1.31, 0 | 2.29, 1.55, 3.66 | -0.18, 0.08, 0 |
| `fuel_vent_line` | ext | 1 | 1.51, 1.88, -2.29 | 0.11, 0.16, 0.02 | -0.2, 0.07, 0 |
| `fuselage` | ext | 6 | -0.31, 1.22, 0 | 6.37, 1.46, 1.11 | 0 |
| `fuselage_frame` | int | 1 | -0.38, 0.9, 0 | 0.02, 0.69, 0.81 | 0, 0.05, 0 |
| `fuselage_skin` | int | 2 | 0.66, 0.97, 0.5 | 0.99, 0.53, 0.11 | 0.04, 0, 0 |
| `g1000_displays_gi275` | ext | 1 | 2.5, 1.27, -0.03 | 0.01, 0.31, 0.69 | 0, 0.02, 0.04 |
| `gear_bulkhead` | int | 2 | 1.15, 0.56, 0 | 0.05, 0.11, 0.97 | 0, -0.05, 0 |
| `gear_leg_bolt` | int | 2 | 1.56, 0.61, 0 | 0.03, 0.08, 0.94 | 0.01, -0.03, 0 |
| `gear_leg_fairing` | ext | 1 | 1.48, 0.53, 0 | 0.34, 0.25, 1.81 | 0, -0.06, -0.04 |
| `glareshield` | ext | 1 | 2.53, 1.48, 0 | 0.23, 0.06, 0.85 | 0, 0.02, 0.07 |
| `gps_antenna` | ext | 2 | 1.8, 2.07, 0 | 0.13, 0.03, 0.09 | 0, 0.05, 0 |
| `grease_seal` | int | 4 | 1.54, 0.22, 0 | 0.06, 0.06, 2.72 | 0.06, -0.09, 0 |
| `ground_strap` | int | 2 | 3.03, 1.2, 0.13 | 0.11, 0.09, 0.06 | 0.01, -0.02, -0.08 |
| `ground_stud` | int | 2 | 2.9, 1.33, -0.21 | 0.02, 0.06, 0.05 | 0, 0, -0.04 |
| `hand_microphone` | int | 3 | 2.28, 0.94, 0.06 | 0.18, 0.15, 0.06 | 0, 0.01, 0.09 |
| `headliner` | int | 2 | 1.45, 1.81, 0 | 1.43, 0.16, 0.9 | 0, -0.04, 0 |
| `headrest` | int | 1 | 0.97, 1.48, 0 | 0.95, 0.29, 0.77 | 0, 0.08, 0.01 |
| `headset_jacks` | int | 6 | 1.64, 1.08, 0 | 1.28, 0.03, 1.07 | -0.02, 0, 0.04 |
| `heat_shroud` | int | 4 | 3.37, 0.97, 0 | 0.29, 0.17, 0.15 | 0, 0.02, 0 |
| `heat_shroud_inlet` | int | 1 | 3.46, 0.93, -0.07 | 0.06, 0.06, 0.06 | -0.01, -0.01, 0 |
| `horizontal_stabilizer` | ext | 1 | -2.58, 0.88, 0 | 0.76, 0.11, 3 | 0, 0, 0.05 |
| `hose_fire_sleeve` | int | 2 | 3.09, 1.16, -0.05 | 0.4, 0.19, 0.06 | -0.01, -0.01, -0.14 |
| `hour_meter` | int | 4 | 2.51, 1.38, 0.38 | 0.04, 0.02, 0.05 | 0, 0, 0.05 |
| `hub_cap` | int | 2 | 1.54, 0.22, 0 | 0.12, 0.12, 2.77 | 0.07, -0.09, 0 |
| `hydraulic_lifter` | int | 2 | 3.45, 1.47, 0.05 | 0.08, 0.02, 0.07 | 0.02, 0.01, -0.14 |
| `idler_gear` | int | 2 | 3, 1.41, 0 | 0.02, 0.07, 0.17 | 0, 0, -0.12 |
| `ignition_harness` | int | 1 | 3.28, 1.39, 0 | 0.76, 0.3, 0.59 | 0, 0, -0.14 |
| `ignition_key` | int | 1 | 2.47, 1.13, -0.37 | 0.07, 0.02, 0.03 | 0, 0, 0.01 |
| `ignition_lead` | int | 2 | 3.14, 1.49, 0.11 | 0.49, 0.08, 0.36 | 0, 0.03, -0.12 |
| `ignition_lead_clamp` | int | 2 | 3.03, 1.52, 0 | 0.02, 0.03, 0.17 | 0, 0.01, -0.14 |
| `ignition_lead_nut` | int | 1 | 3.38, 1.47, 0.29 | 0.02, 0.02, 0.02 | 0, 0.02, -0.13 |
| `ignition_switch` | int | 1 | 2.49, 1.14, -0.37 | 0.03, 0.03, 0.04 | 0 |
| `impulse_coupling` | int | 2 | 2.96, 1.47, -0.08 | 0.02, 0.04, 0.04 | 0, 0.01, -0.16 |
| `induction_air_filter` | int | 1 | 3.64, 1.12, 0 | 0.03, 0.08, 0.2 | 0 |
| `inertia_reel` | int | 4 | 1.05, 1.4, 0 | 0.95, 0.95, 0.88 | 0, 0.03, 0 |
| `injector_line` | int | 2 | 3.29, 1.49, 0 | 0.42, 0.08, 0.64 | 0, 0.02, -0.14 |
| `inner_tube` | int | 2 | 1.54, 0.22, 0 | 0.42, 0.42, 2.69 | 0.03, -0.09, 0 |
| `instrument_panel` | int | 1 | 2.53, 1.25, 0 | 0.08, 0.41, 0.84 | 0, 0, 0.04 |
| `intake_gasket` | int | 2 | 3.38, 1.26, 0 | 0.47, 0, 0.73 | 0.01, -0.01, -0.14 |
| `intake_pipe` | int | 1 | 3.36, 1.16, 0 | 0.5, 0.19, 0.73 | 0, 0, -0.14 |
| `intake_port` | int | 2 | 3.44, 1.33, 0.33 | 0.09, 0.17, 0.07 | 0, -0.02, -0.14 |
| `intake_valve` | int | 1 | 3.42, 1.4, 0.34 | 0.05, 0.05, 0.13 | -0.02, 0, -0.14 |
| `integrated_avionics_unit` | int | 2 | -0.17, 0.85, 0 | 0.25, 0.14, 0.18 | 0, -0.01, -0.06 |
| `intercylinder_baffle` | int | 1 | 3.38, 1.36, 0 | 0.32, 0.17, 0.74 | 0, 0, -0.14 |
| `landing_light_lamp` | int | 3 | 2.16, 2, -2.84 | 0.09, 0.08, 0.09 | -0.18, 0.02, -0.05 |
| `landing_taxi_lights` | ext | 2 | 2.16, 2, -2.77 | 0.11, 0.13, 0.34 | -0.18, 0.02, -0.03 |
| `light_lens` | ext | 2 | 2.16, 2, -2.77 | 0.13, 0.15, 0.37 | -0.18, 0.02, -0.05 |
| `light_switches` | int | 3 | 2.5, 1.18, -0.14 | 0.06, 0.03, 0.09 | 0, 0, 0.05 |
| `lining_rivet` | int | 2 | 1.6, 0.24, 0 | 0.04, 0.1, 2.43 | 0, -0.09, -0.04 |
| `magnetic_compass` | int | 3 | 2.53, 1.6, 0 | 0.08, 0.11, 0.07 | 0, 0.03, -0.01 |
| `magneto_cap` | int | 1 | 2.92, 1.47, -0.08 | 0.03, 0.08, 0.06 | 0, 0, -0.12 |
| `magneto_capacitor` | int | 2 | 2.91, 1.45, -0.07 | 0.04, 0.02, 0.03 | 0, -0.01, -0.13 |
| `magneto_coil` | int | 2 | 2.93, 1.49, -0.08 | 0.02, 0.02, 0.05 | 0, 0.01, -0.12 |
| `magneto_drive_gear` | int | 1 | 2.99, 1.47, -0.08 | 0.04, 0.07, 0.07 | 0, 0.01, -0.17 |
| `magneto_flange_clamp` | int | 1 | 2.96, 1.46, 0 | 0.02, 0.08, 0.18 | 0, 0, -0.13 |
| `magneto_rotor` | int | 2 | 2.94, 1.47, -0.08 | 0.06, 0.03, 0.02 | 0, 0, -0.13 |
| `magnetometer` | int | 2 | 1.54, 2.05, -4.24 | 0.1, 0.08, 0.14 | -0.18, 0, 0 |
| `magnetos` | int | 1 | 2.93, 1.47, 0 | 0.07, 0.08, 0.22 | 0, 0, -0.14 |
| `main_axle` | int | 2 | 1.54, 0.22, 0 | 0.11, 0.11, 2.76 | -0.05, -0.09, 0 |
| `main_bearing` | int | 2 | 3.39, 1.37, 0 | 0.64, 0.07, 0.07 | 0.04, 0, -0.14 |
| `main_fuse` | int | 2 | 2.95, 1.14, -0.29 | 0.02, 0.02, 0.01 | 0, 0, -0.01 |
| `main_gear_strut` | ext | 1 | 1.56, 0.44, 0 | 0.15, 0.4, 2.34 | 0, -0.05, 0 |
| `main_wheel_tire` | ext | 2 | 1.54, 0.22, 0 | 0.44, 0.44, 2.73 | 0, -0.09, 0 |
| `map_light` | int | 3 | 2.34, 1.1, -0.23 | 0.02, 0.02, 0.1 | 0, 0.01, 0.04 |
| `marker_antenna` | ext | 2 | -0.36, 0.54, 0 | 0.28, 0.06, 0.05 | 0, -0.02, 0 |
| `master_avionics_switches` | int | 3 | 2.5, 1.14, -0.29 | 0.03, 0.05, 0.07 | 0 |
| `master_cylinder_piston` | int | 2 | 2.68, 0.9, -0.27 | 0.05, 0.07, 0.2 | 0, 0, -0.02 |
| `master_cylinder_spring` | int | 1 | 2.7, 0.85, -0.27 | 0.04, 0.05, 0.2 | 0, -0.03, -0.03 |
| `mfd_screen` | int | 6 | 2.48, 1.32, 0.17 | 0.02, 0.22, 0.3 | 0, 0.04, 0.06 |
| `mixture_arm` | int | 1 | 3.43, 1.06, -0.06 | 0.03, 0.01, 0.05 | -0.01, -0.01, -0.14 |
| `mixture_cable` | int | 2 | 2.96, 1.06, -0.02 | 0.94, 0.07, 0.14 | 0.01, -0.02, 0.06 |
| `mixture_control` | int | 2 | 2.45, 1.09, 0.04 | 0.09, 0.04, 0.04 | 0, 0, 0.06 |
| `muffler_core` | int | 2 | 3.36, 0.96, 0 | 0.29, 0.11, 0.12 | 0, 0, -0.04 |
| `muffler_heat_shroud` | int | 1 | 3.36, 0.91, 0.06 | 0.37, 0.22, 0.32 | 0 |
| `muffler_shell` | int | 2 | 3.36, 0.95, 0 | 0.38, 0.13, 0.13 | 0, -0.02, 0 |
| `nav_antenna` | ext | 2 | -3.72, 2.23, 0 | 0.44, 0.03, 0.89 | 0, 0.07, 0.05 |
| `nav_light_lamp` | int | 6 | 1.96, 2.07, 0 | 0.03, 0.02, 10.94 | 0.23, 0.02, -0.03 |
| `nav_light_lens` | ext | 2 | 1.96, 2.07, 0 | 0.04, 0.04, 10.95 | 0.22, 0.02, -0.03 |
| `navigation_lights` | ext | 2 | 1.96, 2.07, 0 | 0.03, 0.03, 10.94 | 0.21, 0.02, -0.02 |
| `nose_axle` | int | 1 | 3.19, 0.18, 0 | 0.04, 0.04, 0.19 | 0.04, -0.1, -0.02 |
| `nose_gear_fork` | ext | 1 | 3.14, 0.3, 0 | 0.13, 0.24, 0.18 | 0, -0.07, -0.02 |
| `nose_gear_strut` | ext | 1 | 3.09, 0.55, 0 | 0.12, 0.32, 0.08 | 0, -0.05, -0.02 |
| `nose_strut_cylinder` | int | 1 | 3.09, 0.55, 0 | 0.12, 0.2, 0.07 | 0, -0.05, -0.04 |
| `nose_strut_lower_mount` | int | 1 | 3, 0.59, 0 | 0.25, 0.1, 0.12 | 0, -0.03, -0.02 |
| `nose_strut_piston` | int | 1 | 3.1, 0.52, 0 | 0.11, 0.23, 0.06 | 0, -0.07, -0.03 |
| `nose_strut_upper_mount` | int | 1 | 3, 0.64, 0 | 0.23, 0.08, 0.11 | 0, -0.02, -0.01 |
| `nose_strut_valve` | int | 2 | 3.07, 0.66, 0 | 0.07, 0.09, 0.07 | 0, -0.03, -0.02 |
| `nose_wheel_fairing` | ext | 1 | 3.11, 0.27, 0 | 0.78, 0.3, 0.21 | 0, -0.07, -0.1 |
| `nose_wheel_tire` | ext | 2 | 3.19, 0.18, 0 | 0.36, 0.36, 0.13 | 0, -0.1, -0.02 |
| `nozzle_air_screen` | int | 2 | 3.3, 1.44, 0 | 0.42, 0.02, 0.64 | 0, 0.01, -0.13 |
| `nozzle_restrictor` | int | 2 | 3.3, 1.45, 0 | 0.41, 0.01, 0.63 | 0, 0.01, -0.13 |
| `oat_probe` | ext | 1 | 1.89, 2.07, 0.17 | 0.03, 0.05, 0.03 | 0.18, 0.05, 0 |
| `oil_access_door` | ext | 3 | 3.11, 1.51, 0.28 | 0.17, 0.07, 0.15 | 0.02, 0.14, -0.04 |
| `oil_control_ring` | int | 4 | 3.38, 1.37, 0 | 0.53, 0.13, 0.42 | 0.03, 0, -0.14 |
| `oil_cooler` | int | 1 | 3.05, 1.32, 0.29 | 0.04, 0.17, 0.2 | 0, 0, -0.14 |
| `oil_cooler_bypass_valve` | int | 1 | 2.97, 1.45, 0.15 | 0.05, 0.06, 0.12 | 0, 0, -0.14 |
| `oil_cooler_core` | int | 3 | 3.05, 1.32, 0.3 | 0.03, 0.13, 0.13 | 0, 0, -0.12 |
| `oil_cooler_hose` | int | 2 | 2.98, 1.36, 0.17 | 0.15, 0.17, 0.06 | 0, 0.02, -0.12 |
| `oil_drain_plug` | int | 1 | 3.13, 1.11, 0.05 | 0.04, 0.03, 0.03 | 0, -0.02, -0.14 |
| `oil_filler_dipstick` | int | 1 | 3.06, 1.47, 0.25 | 0.04, 0.04, 0.04 | 0, 0, -0.14 |
| `oil_filler_tube` | int | 1 | 3.07, 1.37, 0.18 | 0.05, 0.2, 0.15 | 0.02, 0.03, -0.14 |
| `oil_filter` | int | 1 | 2.92, 1.43, 0 | 0.06, 0.07, 0.07 | 0, 0, -0.14 |
| `oil_filter_adapter` | int | 2 | 2.95, 1.43, 0 | 0.02, 0.06, 0.06 | 0, 0.02, -0.15 |
| `oil_filter_element` | int | 2 | 2.93, 1.43, 0 | 0.05, 0.06, 0.06 | 0, 0, -0.12 |
| `oil_filter_gasket` | int | 1 | 2.95, 1.43, 0 | 0, 0.06, 0.06 | 0, -0.02, -0.14 |
| `oil_pressure_relief_valve` | int | 2 | 3.11, 1.5, 0.04 | 0.03, 0.06, 0.03 | 0.01, 0.02, -0.14 |
| `oil_pressure_sensor` | int | 2 | 3.06, 1.42, 0.31 | 0.08, 0.06, 0.09 | 0.01, 0.01, -0.13 |
| `oil_pump` | int | 1 | 3.01, 1.3, 0 | 0.03, 0.07, 0.04 | 0, 0, -0.14 |
| `oil_pump_gears` | int | 1 | 3.01, 1.3, 0 | 0.04, 0.05, 0.03 | 0, 0, -0.13 |
| `oil_return_hose` | int | 2 | 3.38, 1.26, 0 | 0.29, 0.02, 0.33 | 0, -0.02, -0.14 |
| `oil_return_tube` | int | 1 | 3.38, 1.31, 0 | 0.32, 0.11, 0.82 | 0, -0.02, -0.14 |
| `oil_suction_screen` | int | 2 | 3.13, 1.14, -0.04 | 0.1, 0.04, 0.04 | 0, 0, -0.12 |
| `oil_sump` | int | 1 | 3.33, 1.16, 0 | 0.51, 0.12, 0.23 | 0, -0.04, -0.14 |
| `oil_sump_gasket` | int | 1 | 3.33, 1.22, 0 | 0.51, 0, 0.23 | 0, -0.02, -0.14 |
| `oil_sump_screen` | int | 1 | 3.33, 1.18, 0 | 0.5, 0.05, 0.22 | 0, 0, -0.14 |
| `oil_temperature_probe` | int | 2 | 2.95, 1.37, -0.05 | 0.07, 0.05, 0.02 | 0, 0, -0.13 |
| `overhead_vent` | int | 4 | 1.69, 1.78, 0 | 0.75, 0.08, 0.87 | 0, -0.02, 0 |
| `p_lead` | int | 3 | 2.89, 1.41, 0 | 0.03, 0.08, 0.2 | 0, -0.01, -0.14 |
| `panel_cooling_fan` | int | 2 | 2.62, 1.41, -0.03 | 0.1, 0.07, 0.11 | 0, 0.01, 0.01 |
| `parking_brake_handle` | int | 3 | 2.52, 1.03, -0.26 | 0.12, 0.04, 0.17 | 0, -0.01, 0.06 |
| `pedal_pad` | int | 2 | 2.65, 0.75, 0 | 0.01, 0.06, 0.8 | 0, -0.02, -0.01 |
| `pfd_screen` | int | 6 | 2.48, 1.32, -0.24 | 0.02, 0.22, 0.3 | 0, 0.04, 0.06 |
| `pilot_seat` | int | 1 | 1.67, 1.06, -0.26 | 0.6, 0.8, 0.45 | -0.09, 0.05, 0 |
| `piston_head` | int | 1 | 3.45, 1.37, 0.22 | 0.13, 0.13, 0.03 | 0.05, 0, -0.14 |
| `piston_pin` | int | 4 | 3.38, 1.37, 0 | 0.5, 0.02, 0.39 | 0, 0, -0.17 |
| `piston_pin_bushing` | int | 4 | 3.38, 1.37, 0 | 0.42, 0.03, 0.4 | 0, 0, -0.16 |
| `piston_pin_plug` | int | 4 | 3.38, 1.37, 0 | 0.53, 0.02, 0.39 | 0, 0, -0.18 |
| `piston_ring_groove` | int | 2 | 3.45, 1.37, 0.22 | 0.13, 0.13, 0.03 | 0.04, 0, -0.14 |
| `piston_rings` | int | 4 | 3.38, 1.37, 0 | 0.53, 0.13, 0.47 | 0, 0, -0.14 |
| `piston_skirt` | int | 1 | 3.45, 1.37, 0.18 | 0.13, 0.13, 0.06 | 0.02, 0, -0.14 |
| `pitch_servo` | int | 2 | -1.47, 0.8, -0.16 | 0.18, 0.08, 0.23 | -0.01, 0.02, 0 |
| `pitot_drain_hole` | ext | 2 | 1.98, 1.79, -1.66 | 0.01, 0, 0.01 | -0.2, -0.02, 0 |
| `pitot_heat_switch` | int | 3 | 2.5, 1.14, -0.16 | 0.06, 0.03, 0.01 | 0, 0, 0.05 |
| `pitot_heater_element` | int | 2 | 1.95, 1.87, -1.66 | 0.22, 0.16, 0.02 | -0.2, -0.03, -0.01 |
| `pitot_line` | int | 6 | 2.29, 1.66, -0.78 | 0.88, 0.65, 1.78 | -0.21, -0.03, -0.01 |
| `pitot_mast` | ext | 1 | 1.85, 1.84, -1.66 | 0.14, 0.12, 0.07 | -0.2, 0, 0.02 |
| `pitot_static` | ext | 2 | 2.25, 1.51, -1.1 | 0.85, 0.83, 1.14 | -0.2, -0.01, 0 |
| `plug_center_electrode` | int | 1 | 3.4, 1.44, 0.29 | 0.03, 0.03, 0.01 | 0, 0.02, -0.13 |
| `plug_gasket` | int | 1 | 3.4, 1.44, 0.29 | 0.02, 0.01, 0.02 | 0, 0.01, -0.14 |
| `plug_ground_electrode` | int | 1 | 3.41, 1.43, 0.29 | 0.01, 0.01, 0 | 0, 0.01, -0.14 |
| `plug_insulator` | int | 1 | 3.39, 1.45, 0.29 | 0.04, 0.04, 0.01 | 0, 0.01, -0.13 |
| `plug_shell` | int | 1 | 3.4, 1.44, 0.29 | 0.04, 0.04, 0.02 | 0, 0.01, -0.14 |
| `plug_terminal` | int | 1 | 3.38, 1.46, 0.29 | 0.02, 0.02, 0.02 | 0, 0.01, -0.13 |
| `power_distribution_jbox` | int | 1 | 2.93, 1.1, -0.3 | 0.09, 0.19, 0.17 | 0 |
| `power_outlet` | int | 4 | 2.19, 0.82, 0 | 0.04, 0.06, 0.03 | 0, 0, 0.09 |
| `propeller` | ext | 2 | 3.85, 1.37, 0 | 0.09, 0.7, 1.7 | 0, 0, -0.25 |
| `propeller_blade` | int | 1 | 3.84, 1.55, 0.47 | 0.08, 0.34, 0.77 | 0, 0, -0.29 |
| `propeller_bolt` | int | 2 | 3.83, 1.37, 0 | 0.13, 0.11, 0.1 | 0, 0, -0.3 |
| `propeller_hub` | int | 1 | 3.85, 1.37, 0 | 0.09, 0.14, 0.21 | 0, 0, -0.29 |
| `propeller_spacer` | int | 1 | 3.8, 1.37, 0 | 0.03, 0.12, 0.12 | 0, -0.03, -0.25 |
| `propeller_tip` | ext | 1 | 3.84, 1.37, 0 | 0.02, 0.71, 1.82 | 0, 0, -0.28 |
| `ptt_switch` | int | 2 | 2.36, 1.23, 0 | 0.01, 0.02, 0.76 | 0, 0.03, 0.02 |
| `pulley` | int | 1 | -0.01, 1.29, -0.02 | 5.37, 1.51, 6.59 | 0 |
| `pulley_bearing` | int | 2 | 1.18, 1.95, 0.34 | 0.01, 0.03, 0.03 | 0, 0, -0.02 |
| `pulley_bracket` | int | 2 | 1.16, 1.94, 0.34 | 0.08, 0.1, 0.07 | 0, -0.02, 0 |
| `pushrod` | int | 2 | 3.45, 1.46, 0.25 | 0.07, 0.03, 0.36 | 0.03, 0, -0.14 |
| `pushrod_tube` | int | 2 | 3.38, 1.46, 0 | 0.48, 0.03, 0.73 | 0, 0.02, -0.14 |
| `rear_baffle` | int | 1 | 3.08, 1.38, 0.01 | 0.02, 0.3, 0.77 | 0, 0.14, -0.03 |
| `rear_seat` | int | 1 | 0.82, 1.04, 0 | 0.6, 0.84, 0.96 | 0, 0.06, -0.05 |
| `rear_side_window` | ext | 2 | 0.78, 1.4, 0 | 0.68, 0.3, 1.11 | -0.04, 0, 0 |
| `rear_spar` | int | 2 | 1.22, 2.01, 0 | 0.3, 0.25, 10.4 | -0.18, 0.02, 0 |
| `rear_window` | ext | 1 | 0.31, 1.57, 0 | 0.41, 0.51, 0.84 | 0, 0.04, 0.03 |
| `refuel_handle` | ext | 1 | 2.76, 1.5, 0 | 0.17, 0.06, 0.79 | 0, 0.03, 0 |
| `refuel_step` | ext | 4 | 2.15, 0.87, 0 | 0.14, 0.1, 1.68 | -0.09, 0.01, 0 |
| `registration_marks` | ext | 2 | -0.52, 0.95, 0 | 1.02, 0.23, 0.91 | 0.03, 0, 0 |
| `rocker_arm` | int | 2 | 3.45, 1.42, 0.42 | 0.08, 0.07, 0.03 | 0.02, 0, -0.14 |
| `rocker_box_cover` | int | 1 | 3.38, 1.41, 0 | 0.51, 0.1, 0.9 | 0, 0, -0.14 |
| `rocker_cover_gasket` | int | 2 | 3.38, 1.41, 0 | 0.51, 0.1, 0.85 | 0, 0.02, -0.14 |
| `rocker_cover_screw` | int | 4 | 3.38, 1.41, 0 | 0.5, 0.1, 0.87 | 0.01, 0, -0.14 |
| `rocker_shaft` | int | 1 | 3.45, 1.42, 0.42 | 0.11, 0.01, 0.01 | 0, 0, -0.17 |
| `rod_bearing` | int | 4 | 3.38, 1.37, 0 | 0.42, 0.13, 0.06 | -0.03, 0, -0.14 |
| `rod_bolt` | int | 4 | 3.38, 1.37, 0 | 0.41, 0.16, 0.05 | 0.03, 0, -0.14 |
| `rod_cap` | int | 4 | 3.38, 1.37, 0 | 0.42, 0.16, 0.07 | -0.02, 0, -0.14 |
| `rod_end_bearing` | int | 3 | 1.14, 2.05, 3.85 | 0.05, 0.02, 0.03 | 0.2, 0.01, 0.02 |
| `rod_end_jam_nut` | int | 1 | 1.13, 2.05, 3.85 | 0.01, 0.02, 0.02 | 0.21, 0.01, 0.03 |
| `roll_servo` | int | 2 | 1.49, 2.01, 3 | 0.07, 0.08, 0.2 | 0.18, 0, 0 |
| `rudder` | ext | 2 | -3.45, 1.54, 0 | 1.25, 1.53, 0.09 | 0, 0.04, 0.08 |
| `rudder_bar` | int | 3 | 2.72, 0.69, 0 | 0.08, 0.13, 0.83 | 0, -0.02, -0.04 |
| `rudder_cable` | int | 2 | -0.37, 0.67, 0.04 | 4.94, 0.26, 0.19 | 0, -0.04, 0 |
| `rudder_pedals` | int | 1 | 2.7, 0.75, 0 | 0.09, 0.09, 0.8 | 0, -0.02, -0.02 |
| `rudder_stop_bolt` | int | 2 | -2.79, 0.81, 0 | 0.05, 0.03, 0.09 | 0, -0.03, 0.05 |
| `safety_belts` | int | 1 | 1.64, 1.14, 0 | 0.24, 0.64, 0.96 | 0, 0.05, 0 |
| `safety_wire` | int | 1 | 2.92, 1.41, 0.02 | 0.06, 0.05, 0.03 | 0.02, -0.01, -0.14 |
| `sampler_poppet` | int | 6 | 2.21, 1.23, 0 | 1.49, 1.3, 1.81 | -0.18, 0.01, 0 |
| `seat_cushion` | int | 1 | 1.74, 0.85, -0.26 | 0.47, 0.14, 0.45 | -0.09, 0.09, -0.01 |
| `seat_frame` | int | 2 | 1.66, 1.04, -0.26 | 0.51, 0.76, 0.4 | -0.15, 0.05, 0 |
| `seat_height_crank` | int | 2 | 1.95, 0.73, 0.18 | 0.1, 0.08, 0.58 | 0, 0.05, -0.02 |
| `seat_lock_pin` | int | 3 | 1.9, 0.69, -0.26 | 0.06, 0.1, 0.03 | -0.11, 0.06, -0.03 |
| `seat_position_handle` | int | 2 | 1.96, 0.7, 0 | 0.1, 0.07, 0.74 | 0, 0.05, -0.02 |
| `seat_rail_stop` | int | 1 | 1.79, 0.65, 0 | 0.68, 0.06, 0.58 | 0, 0.07, 0 |
| `seat_recline_lever` | int | 2 | 1.51, 0.73, 0 | 0.91, 0.1, 0.58 | 0, 0.05, -0.02 |
| `seat_roller` | int | 3 | 1.68, 0.67, -0.26 | 0.32, 0.07, 0.05 | -0.09, 0.05, 0.05 |
| `seats_rails` | int | 1 | 1.79, 0.64, 0 | 0.7, 0.04, 0.55 | 0, 0.05, 0 |
| `selector_rotor` | int | 2 | 2.14, 0.66, 0 | 0.04, 0.04, 0.04 | 0, 0.06, 0 |
| `sender_float` | int | 4 | 1.61, 1.99, 0 | 0.12, 0.06, 2.58 | -0.18, 0.11, 0.01 |
| `servo_air_diaphragm` | int | 2 | 3.43, 1.1, 0.05 | 0.07, 0.07, 0.02 | 0.02, 0, -0.14 |
| `servo_ball_valve` | int | 2 | 3.43, 1.1, 0.04 | 0.02, 0.02, 0.02 | 0.01, 0, -0.14 |
| `servo_fuel_diaphragm` | int | 3 | 3.43, 1.1, 0.04 | 0.07, 0.07, 0.01 | 0.01, 0, -0.14 |
| `servo_fuel_hose` | int | 2 | 3.14, 1.2, -0.05 | 0.5, 0.25, 0.05 | -0.02, -0.01, -0.14 |
| `servo_impact_tubes` | int | 2 | 3.46, 1.09, 0 | 0.02, 0.03, 0.06 | 0, 0, -0.17 |
| `servo_inlet_screen` | int | 2 | 3.41, 1.11, -0.05 | 0.04, 0.01, 0.01 | 0, 0, -0.13 |
| `servo_mixture_valve` | int | 2 | 3.44, 1.08, -0.04 | 0.02, 0.04, 0.02 | 0, -0.01, -0.14 |
| `servo_venturi` | int | 2 | 3.45, 1.1, 0 | 0.05, 0.06, 0.06 | 0, 0, -0.16 |
| `shimmy_damper` | ext | 1 | 3.17, 0.48, 0.05 | 0.15, 0.06, 0.07 | 0.01, -0.04, -0.05 |
| `shimmy_damper_rod` | int | 1 | 3.17, 0.48, 0.07 | 0.15, 0.05, 0.02 | 0.01, -0.03, -0.02 |
| `shimmy_piston` | int | 2 | 3.18, 0.48, 0.07 | 0.02, 0.03, 0.03 | 0.01, -0.03, -0.03 |
| `shoulder_harness` | int | 3 | 1.61, 1.19, -0.28 | 0.18, 0.53, 0.38 | 0, 0.06, -0.04 |
| `side_baffle` | int | 2 | 3.37, 1.41, 0 | 0.57, 0.11, 0.73 | 0.02, 0.12, -0.04 |
| `spar_cap` | int | 2 | 1.81, 1.99, 0 | 0.06, 0.19, 3.24 | -0.18, 0.06, 0 |
| `spar_web` | int | 2 | 1.82, 1.99, 0 | 0.02, 0.18, 3.24 | -0.18, 0.02, -0.03 |
| `spark_plug` | int | 1 | 3.38, 1.37, 0 | 0.55, 0.2, 0.6 | 0, 0, -0.14 |
| `spinner` | ext | 1 | 4.01, 1.37, 0 | 0.4, 0.26, 0.26 | 0, 0, -0.29 |
| `spinner_bulkhead` | ext | 1 | 3.81, 1.37, 0 | 0.04, 0.27, 0.27 | 0, 0.04, -0.29 |
| `spinner_screw` | ext | 2 | 3.82, 1.37, 0 | 0.01, 0.25, 0.26 | 0, 0, -0.32 |
| `stabilizer_attach_bolt` | int | 1 | -2.72, 0.87, 0 | 0.47, 0.05, 0.24 | 0, 0, 0.01 |
| `stabilizer_rib` | int | 1 | -2.61, 0.88, 0 | 0.67, 0.09, 2.09 | 0, 0.04, 0.05 |
| `stabilizer_skin` | int | 1 | -2.6, 0.88, 0 | 0.71, 0.11, 2.99 | 0 |
| `stabilizer_spar` | int | 1 | -2.7, 0.88, 0 | 0.49, 0.1, 2.9 | 0, -0.04, 0.05 |
| `stabilizer_tip` | ext | 1 | -2.71, 0.88, 0 | 0.19, 0.07, 3.45 | 0, 0, 0.01 |
| `stall_horn` | int | 2 | 2.13, 1.73, -0.4 | 0.1, 0.09, 0.1 | -0.18, 0, -0.02 |
| `stall_warning_inlet` | ext | 2 | 2.18, 1.96, -2.37 | 0.04, 0.02, 0.09 | -0.18, 0.01, -0.02 |
| `stall_warning_tube` | int | 4 | 2.17, 1.88, -1.31 | 0.04, 0.23, 2.15 | -0.18, 0.01, -0.04 |
| `standby_battery` | int | 2 | 2.63, 1.28, -0.34 | 0.12, 0.13, 0.18 | -0.01, 0.01, 0.01 |
| `standby_battery_controller` | int | 3 | 2.58, 1.28, -0.19 | 0.03, 0.07, 0.09 | 0, 0, 0.01 |
| `standby_battery_switch` | int | 5 | 2.5, 1.18, -0.29 | 0.06, 0.03, 0.06 | 0, 0, 0.05 |
| `standby_indicator` | int | 5 | 2.48, 1.16, 0 | 0.02, 0.09, 0.08 | 0, 0.03, 0.06 |
| `starter_armature` | int | 2 | 3.68, 1.23, 0.08 | 0.1, 0.06, 0.06 | 0, 0, -0.12 |
| `starter_brushes` | int | 3 | 3.64, 1.24, 0.08 | 0.02, 0.07, 0.07 | 0, 0, -0.12 |
| `starter_field_magnets` | int | 2 | 3.68, 1.24, 0.08 | 0.04, 0.08, 0.08 | 0, 0, -0.11 |
| `starter_housing` | int | 1 | 3.67, 1.23, 0.08 | 0.08, 0.1, 0.08 | 0, 0, -0.1 |
| `starter_motor` | int | 1 | 3.73, 1.24, 0.08 | 0.13, 0.09, 0.1 | 0, 0, -0.14 |
| `starter_mount_bolt` | int | 1 | 3.71, 1.25, 0.08 | 0.03, 0.06, 0.1 | 0, 0, -0.15 |
| `starter_pinion` | int | 1 | 3.75, 1.24, 0.08 | 0.05, 0.05, 0.06 | 0, 0, -0.16 |
| `starter_relay` | int | 2 | 2.91, 1.07, -0.25 | 0.04, 0.06, 0.04 | 0.01, 0, -0.02 |
| `starter_ring_gear` | int | 1 | 3.77, 1.37, 0 | 0.04, 0.26, 0.26 | 0, 0, -0.19 |
| `static_line` | int | 2 | 2.66, 1.25, -0.21 | 0.16, 0.29, 0.64 | -0.03, -0.02, -0.01 |
| `static_port` | ext | 2 | 2.66, 1.11, -0.53 | 0.05, 0.05, 0.01 | -0.04, -0.04, 0 |
| `steering_bungee` | int | 1 | 2.91, 0.6, 0 | 0.32, 0.27, 0.4 | 0, -0.02, -0.04 |
| `steering_collar` | ext | 1 | 3.1, 0.47, 0 | 0.1, 0.05, 0.19 | 0, -0.03, -0.02 |
| `steering_rod` | int | 1 | 2.96, 0.54, 0 | 0.21, 0.19, 0.32 | 0, -0.04, -0.05 |
| `strainer_bowl` | int | 2 | 2.95, 0.79, -0.2 | 0.06, 0.06, 0.06 | 0, -0.02, 0 |
| `strainer_drain` | int | 2 | 2.95, 0.67, -0.15 | 0.04, 0.19, 0.11 | 0, -0.03, 0 |
| `strainer_gasket` | int | 1 | 2.95, 0.82, -0.2 | 0.06, 0, 0.06 | 0, -0.01, 0 |
| `strainer_screen` | int | 2 | 2.95, 0.8, -0.2 | 0.04, 0.03, 0.04 | 0, -0.01, 0 |
| `stringer` | int | 1 | -1.69, 0.91, -0.03 | 3.2, 0.7, 0.79 | 0 |
| `strobe_flash_tube` | int | 6 | 1.9, 2.07, 0 | 0.02, 0.02, 10.98 | 0.23, 0.05, 0 |
| `strobe_lights` | ext | 2 | 1.9, 2.07, 0 | 0.03, 0.03, 11 | -0.21, 0.05, 0 |
| `strobe_power_supply` | int | 4 | 1.78, 2.09, 0 | 0.25, 0.06, 10.88 | 0.24, 0.04, 0 |
| `strut_attach_fitting` | int | 4 | 2.02, 1.32, 0 | 0.41, 1.54, 5.16 | -0.09, 0.02, 0 |
| `strut_end_fitting` | int | 2 | 2.05, 1.3, 0 | 0.35, 1.23, 5.02 | -0.09, -0.04, 0 |
| `strut_fairing_lower` | ext | 2 | 2.18, 0.69, 0 | 0.24, 0.18, 1.3 | -0.09, -0.05, 0 |
| `strut_fairing_upper` | ext | 2 | 1.91, 1.87, 0 | 0.2, 0.11, 5.27 | -0.09, -0.04, 0 |
| `strut_lower_bolt` | int | 2 | 2.18, 0.7, 0 | 0.09, 0.03, 1.12 | -0.09, -0.01, -0.04 |
| `strut_orifice` | int | 1 | 3.07, 0.6, 0 | 0.07, 0.09, 0.06 | 0, -0.04, -0.02 |
| `strut_seal` | int | 2 | 3.11, 0.48, 0 | 0.07, 0.05, 0.06 | 0, -0.06, -0.03 |
| `strut_tube` | int | 2 | 2.05, 1.3, 0 | 0.36, 1.15, 4.88 | -0.09, -0.05, -0.01 |
| `strut_upper_bolt` | int | 2 | 1.91, 1.89, 0 | 0.09, 0.03, 5 | -0.09, -0.01, -0.04 |
| `sun_visor` | int | 2 | 2.16, 1.76, 0 | 0.06, 0.17, 0.63 | 0, 0.01, -0.02 |
| `switch_contacts` | int | 4 | 2.5, 1.18, -0.18 | 0.03, 0.02, 0.01 | -0.01, 0, 0.06 |
| `tach_drive` | int | 1 | 2.94, 1.39, 0.06 | 0.04, 0.04, 0.03 | 0, 0, -0.14 |
| `tail_tiedown_ring` | ext | 1 | -2.87, 0.63, 0 | 0.06, 0.06, 0.04 | 0, -0.02, 0 |
| `tailcone_bulkhead` | int | 1 | -1.81, 0.89, 0 | 2.26, 0.64, 0.74 | 0 |
| `tailcone_cooling_fan` | int | 2 | -0.13, 0.96, 0.02 | 0.16, 0.03, 0.14 | 0, 0.01, -0.02 |
| `tailcone_skin` | int | 1 | -1.19, 1.04, 0.22 | 1, 0.35, 0.31 | 0.04, 0.02, 0 |
| `tailpipe` | ext | 1 | 3.19, 0.72, 0.17 | 0.19, 0.34, 0.09 | 0.01, -0.02, -0.02 |
| `tank_access_cover` | ext | 4 | 1.57, 2.07, 0 | 0.42, 0.05, 3.12 | -0.18, 0.12, 0 |
| `tank_crossover_vent` | int | 4 | 1.62, 2, 0 | 0.02, 0.07, 1.3 | -0.18, 0.11, 0 |
| `tank_filler_neck` | int | 2 | 1.78, 2.04, 0 | 0.13, 0.07, 1.86 | -0.18, 0.06, -0.01 |
| `tank_outlet_screen` | int | 4 | 1.7, 1.9, 0 | 0.03, 0.03, 1.43 | 0.16, 0.08, 0 |
| `tank_sealant_bead` | int | 2 | 1.48, 1.98, 0 | 0.59, 0.2, 3.67 | -0.18, 0.06, 0 |
| `taxi_light_lamp` | int | 3 | 2.17, 2, -2.68 | 0.09, 0.08, 0.09 | -0.18, 0.02, -0.05 |
| `terminal_block` | int | 3 | 2.92, 1.15, -0.37 | 0.05, 0.06, 0.01 | 0, 0.01, -0.02 |
| `terminal_lug` | int | 4 | 2.96, 1.04, -0.3 | 0.02, 0.09, 0.02 | 0, -0.01, -0.01 |
| `throttle_arm` | int | 1 | 3.4, 1.05, -0.02 | 0.04, 0.01, 0.06 | 0, -0.01, -0.14 |
| `throttle_cable` | int | 2 | 2.95, 1.08, -0.05 | 0.9, 0.06, 0.1 | -0.01, -0.01, 0.06 |
| `throttle_control` | int | 2 | 2.45, 1.09, -0.01 | 0.09, 0.04, 0.04 | 0, 0, 0.06 |
| `throttle_plate` | int | 2 | 3.41, 1.1, 0 | 0.02, 0.06, 0.05 | 0, 0, -0.15 |
| `tire_bead` | int | 2 | 1.53, 0.29, 1.28 | 0.23, 0.09, 0.12 | 0, -0.08, 0 |
| `tire_cord_plies` | int | 2 | 1.53, 0.34, 1.29 | 0.4, 0.18, 0.15 | 0, -0.07, 0 |
| `tire_sidewall` | int | 1 | 1.49, 0.34, 1.28 | 0.3, 0.17, 0.16 | 0, -0.06, 0 |
| `tire_tread` | int | 1 | 1.45, 0.36, 1.28 | 0.27, 0.17, 0.13 | 0, -0.05, 0 |
| `tire_valve` | int | 4 | 1.59, 0.16, 0 | 0.01, 0.01, 2.75 | 0.03, -0.09, 0 |
| `toe_brake` | int | 2 | 2.67, 0.86, 0 | 0.03, 0.15, 0.8 | 0, -0.01, 0 |
| `torque_link_bolt` | ext | 1 | 3.05, 0.44, 0 | 0.08, 0.06, 0.08 | 0, -0.04, 0.01 |
| `torque_link_bushing` | int | 1 | 3.04, 0.44, 0 | 0.08, 0.06, 0.06 | 0, -0.06, 0.01 |
| `torque_links` | ext | 1 | 3.05, 0.45, 0 | 0.1, 0.09, 0.06 | 0, -0.05, 0 |
| `tow_bar_pins` | ext | 2 | 3.12, 0.44, 0.01 | 0.12, 0.11, 0.14 | 0, -0.07, -0.06 |
| `transponder_antenna` | ext | 1 | 0.76, 0.45, 0 | 0.13, 0.09, 0.05 | 0, -0.02, 0 |
| `transponder_unit` | int | 2 | -0.53, 0.85, -0.04 | 0.19, 0.14, 0.05 | -0.02, 0, -0.04 |
| `trim_actuator` | int | 3 | -2.81, 0.86, 0.2 | 0.24, 0.06, 0.17 | 0, -0.03, 0.05 |
| `trim_cable` | int | 1 | -0.19, 0.71, -0.04 | 5.02, 0.34, 0.3 | 0, -0.03, 0 |
| `trim_chain` | int | 2 | 2.3, 0.82, 0.03 | 0.05, 0.17, 0.01 | 0.02, 0.04, 0 |
| `trim_pointer` | int | 2 | 2.28, 0.89, -0.02 | 0.02, 0.04, 0.02 | 0, 0.04, 0.01 |
| `trim_wheel_indicator` | int | 1 | 2.3, 0.88, 0 | 0.14, 0.14, 0.02 | 0, 0.04, 0 |
| `trim_wheel_sprocket` | int | 3 | 2.3, 0.88, 0.02 | 0.04, 0.04, 0.05 | 0.02, 0.04, 0 |
| `turnbuckle` | int | 1 | 0.08, 1.33, -0.01 | 2.2, 1.32, 0.53 | 0 |
| `turnbuckle_barrel` | int | 2 | 1.17, 1.99, -0.14 | 0.02, 0.02, 0.07 | 0, 0.01, 0 |
| `turnbuckle_clip` | int | 1 | 1.17, 1.99, -0.13 | 0.02, 0.02, 0.09 | 0, 0.01, 0 |
| `valve_cap` | int | 2 | 1.59, 0.16, 0 | 0.01, 0.01, 2.75 | 0.04, -0.09, 0 |
| `valve_core` | int | 6 | 1.59, 0.16, 0 | 0.01, 0.01, 2.73 | 0.03, -0.09, 0 |
| `valve_guide` | int | 1 | 3.45, 1.4, 0.35 | 0.08, 0.02, 0.06 | 0.03, 0, -0.14 |
| `valve_keeper` | int | 2 | 3.45, 1.4, 0.41 | 0.08, 0.02, 0.02 | 0.04, 0, -0.14 |
| `valve_seat` | int | 1 | 3.44, 1.4, 0.3 | 0.11, 0.05, 0.01 | -0.01, 0, -0.14 |
| `valve_spring` | int | 2 | 3.45, 1.4, 0.39 | 0.09, 0.03, 0.04 | 0.03, 0, -0.14 |
| `valve_spring_retainer` | int | 2 | 3.45, 1.4, 0.4 | 0.09, 0.03, 0.02 | 0.04, 0, -0.14 |
| `valves` | int | 1 | 3.37, 1.4, 0 | 0.5, 0.04, 0.85 | 0, 0, -0.14 |
| `vent_check_valve` | int | 2 | 1.46, 1.97, -2.27 | 0.03, 0.04, 0.07 | -0.18, 0.07, 0 |
| `vent_hose` | int | 3 | 2.09, 1.87, -0.55 | 0.21, 0.21, 0.47 | -0.01, 0.01, -0.01 |
| `vertical_stabilizer` | ext | 1 | -2.96, 1.58, 0 | 1.35, 1.25, 0.12 | 0, 0.04, 0.05 |
| `wheel_bearing` | int | 2 | 1.54, 0.22, 0 | 0.06, 0.06, 2.71 | 0.04, -0.09, 0 |
| `wheel_fairing` | ext | 1 | 1.45, 0.3, 0 | 0.9, 0.33, 2.8 | 0, -0.04, 0 |
| `wheel_half` | int | 2 | 1.54, 0.22, 0 | 0.24, 0.23, 2.72 | 0.05, -0.09, 0 |
| `wheel_tie_bolt` | int | 2 | 1.54, 0.24, 0 | 0.14, 0.13, 2.69 | 0.07, -0.09, 0 |
| `window_hinge` | int | 2 | 1.63, 1.66, 0 | 0.48, 0.04, 1.04 | 0.09, 0.01, 0 |
| `window_latch` | int | 4 | 1.63, 1.29, 0 | 0.17, 0.07, 1.07 | 0.02, 0, 0 |
| `windshield` | ext | 1 | 2.44, 1.68, 0 | 0.47, 0.46, 1.01 | 0, 0.03, -0.03 |
| `windshield_retainer` | ext | 2 | 2.55, 1.51, 0 | 0.34, 0.14, 1 | 0, 0.05, -0.05 |
| `windshield_seal` | int | 1 | 2.44, 1.68, 0 | 0.48, 0.47, 1.02 | 0, 0.05, -0.05 |
| `wing_attach_bolt` | int | 2 | 1.47, 1.96, 0 | 0.75, 0.05, 1.13 | -0.18, 0.02, -0.07 |
| `wing_attach_fitting` | int | 4 | 1.47, 1.97, 0 | 0.73, 0.12, 1.5 | -0.18, 0.02, -0.04 |
| `wing_flaps` | ext | 2 | 0.76, 1.97, 0 | 0.36, 0.15, 5.16 | 0.18, 0.01, 0.04 |
| `wing_fuel_line` | int | 4 | 1.87, 1.87, 0 | 0.35, 0.07, 1.26 | -0.18, 0.06, 0 |
| `wing_inspection_plate` | ext | 2 | 1.45, 1.96, 0 | 0.24, 0.13, 9.71 | -0.18, -0.01, 0 |
| `wing_leading_edge_skin` | ext | 2 | 2.07, 2.03, 0 | 0.22, 0.17, 8.31 | -0.18, 0.02, -0.04 |
| `wing_nose_rib` | int | 2 | 1.99, 2.04, 0 | 0.34, 0.16, 8.34 | -0.18, 0.02, -0.04 |
| `wing_rib` | int | 2 | 1.54, 2.02, 0 | 1.23, 0.26, 10.01 | -0.18, 0.02, 0 |
| `wing_root_fairing` | ext | 2 | 1.39, 1.97, 0 | 1.65, 0.21, 1.2 | -0.18, 0.05, 0 |
| `wing_root_rib` | int | 2 | 1.57, 1.97, 0 | 1.23, 0.18, 1.25 | 0.16, 0.02, 0 |
| `wing_skin` | ext | 2 | 1.39, 2.01, 0 | 1.63, 0.29, 10.56 | -0.18, 0.02, 0 |
| `wing_stringer` | int | 2 | 1.62, 2.01, 0 | 0.81, 0.28, 10.28 | -0.18, 0.06, 0 |
| `wing_strut` | ext | 2 | 2.05, 1.3, 0 | 0.36, 1.23, 5.02 | -0.09, -0.01, 0 |
| `wing_tiedown_ring` | ext | 2 | 1.76, 1.89, 0 | 0.06, 0.08, 5.39 | -0.18, 0, 0 |
| `wing_trailing_rib` | int | 2 | 1.16, 2.06, 0 | 0.22, 0.11, 9.18 | -0.18, 0.02, 0.03 |
| `wingtip` | ext | 2 | 1.53, 2.09, 0 | 1.13, 0.14, 10.9 | -0.21, 0.02, 0 |
| `wingtip_screw` | ext | 4 | 1.74, 2.15, 0 | 0.01, 0.02, 10.6 | -0.21, 0.04, 0 |
| `wire_grommet` | int | 3 | 2.89, 1.3, 0.22 | 0.06, 0.03, 0.03 | 0, 0, -0.04 |
| `wire_harness` | int | 2 | 1.13, 0.93, -0.09 | 3.57, 0.74, 0.64 | -0.02, 0.03, 0 |
| `wire_splice` | int | 4 | 2.92, 0.97, -0.27 | 0.02, 0.08, 0.01 | 0, -0.01, -0.01 |
