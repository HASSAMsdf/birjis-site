# Lesson motion: the contract (`motion` block)

One motion component for every lesson: a stage, a scrub slider the student drags, play / pause / restart, and the steps as text. It sits on top of what the project already has (the app's 3D view and its 0..1 part animations, the lab kit's outlines of the aircraft, the cockpit instruments); it is not a second system. Other blocks: `content/schemas/lesson.schema.json`. The interactive labs (one canvas per lesson with physical sliders): `docs/C172-LABS.md`.

## 1. The block in a lesson file (`body[]`)

```json
{ "type": "motion", "kind": "flow", "scene": "fuel_flow",
  "caption": "رحلة الوقود من الخزان إلى الفوهة", "caption_en": "…",
  "steps": [
    { "at": 0,    "text": "…", "text_en": "…" },
    { "at": 0.18, "text": "…", "text_en": "…" } ] }
```

- `kind`: `model` (a moving part of the 3D aircraft), `explode` (take apart and put together), `flow` (a system's flow), `cockpit` (a panel or a display), `flight` (a flight path), `diagram` (a moving drawing).
- `scene`: an id registered in `site/v2/motion/scenes/`; its registered kind must equal `kind`.
- `steps`: 3 to 8. `at` rises from 0 and stays below 1. The text says what the student sees at that moment; at most 40 words. A step's text is shown whether or not the motion runs, so the block teaches without JavaScript, without WebGL and with reduced motion.
- A `diagram` block without a drawing yet, directly beside a motion, is not shown: the motion is the drawing (`render.mjs`).
- Every number with a unit is `{{fact:key}}`, as everywhere. Caption and step texts are paid text: they live only in the lesson file, never in scene code. Scene code holds ids, geometry and labels of one or two words (Arabic and English pairs).
- One motion block at most per lesson, placed where the text explains that movement.

`npm run validate:content` refuses: an unknown `scene` or `kind`, a `kind` that differs from the scene's, steps out of order, a missing English sibling, a second motion block, and any block type that `render.mjs` does not know (it used to vanish without a word).

## 2. A scene

```js
// site/v2/motion/scenes/<id>.js: a pure function of p. No clock, no random, no state between calls.
export default {
  id: "fuel_flow", kind: "flow", dur: 16,                  // seconds for one run
  labels: { "الخزان الأيسر": "Left tank" },                // every Arabic word the scene draws, with its English
  facts: ["fuel.usable"],                                  // fact keys it draws; the player passes their values, a missing one draws nothing
  draw(g, W, H, p, C, env) { }                             // 2D scenes: p 0..1, C the colours of the page, env {t(ar), fact(key), lang, dpr, reduced}
  // a moving part of the aircraft (three: "aircraft"):  view(p, C) -> what the app's 3D view shows at p (camera, part animations, lit parts)
  // an assembly of its own (three: "prop"):  build(THREE) -> { root, at: {mark: object} },  pose(o, p) -> { pos, target, fov }
  // both may add  over(g, W, H, p, C, env)  for labels and small drawings; env.at(mark) is where a mark is on the picture
};
```

- The same p always draws the same picture: dragging backwards is as right as playing forwards.
- Readable at 340 px width: labels 11 px or more, none cut, none on top of another, in both languages.
- `C.power` (red) and `C.caution` (amber) only for a warning and a caution, never for decoration.
- A 3D scene is drawn by the page's one 3D view and copied into the stage (`GL.paintTo` in `src/js/052-p5c2.js`, called from `src/js/186r-x_c172_motion.js`). Never a second WebGL context. A page without that view (the site's lesson pages, `lessons.html`) keeps the steps and says that the 3D motion is in the app.

## 3. The player (`site/v2/motion/player.js`)

- `mount(figure, {scenes, colours, fact, lang, gl})` turns the static figure of `render.mjs` into the player and returns `{destroy, seek, play, pause, state}`. The app and the site's pages use this one file; `tools/legacy/c172_gen.mjs` bundles it for the app (`src/js/186q-x_c172_motion.gen.js`, global `C7MO`; mounted by `186r`), and `site/v2/motion/page.js` mounts it on pages without the 3D view.
- Controls: play / pause, restart, slider (native `input[type=range]`, 0..1000, works by touch, mouse and keyboard; `aria-valuetext` says the current step). Pressing a step moves there.
- It draws only when something changed: no animation frame is asked for while paused, off screen, or on a hidden tab. One motion plays at a time.
- It plays by itself once, the first time it is well inside the window, and stops at the end. Touching the slider pauses it.
- `prefers-reduced-motion: reduce`: nothing plays by itself and nothing glides; the play button becomes «الخطوة التالية» and jumps from step to step. The slider works as usual.
- No WebGL, or the 3D view lost: the steps stay, with one line that says why the picture is missing and the link to the part.

## 4. Checks

`tests/motion_test.js` (browser, 390 and 1280, Arabic and English): every scene at p = 0, .25, .5, .75, 1 forwards and backwards gives the same picture; drag, play, pause, restart, step press, keyboard; reduced motion; no frame asked for while paused; load time and frame time; no console error. `tests/motion_scenes.test.mjs` (Node, fake canvas): purity, labels with English, no text outside the stage. `tests/security_test.mjs`: no caption or step text in `dist/site` or `dist/app`.

## 5. What was there before, and what this sits on

| Existing | File | Used here for |
|---|---|---|
| Part animations 0..1 of the 3D aircraft (`GL.setAnim`) and take-apart 0..1 (`S.explode`) | `src/js/052-p5c2.js`, `186j-x_c172_ac.js` | `model` scenes |
| Lesson labs, one canvas each (`LK`, `c7lab`) | `src/js/057-p6a~framework.js`, `186k1`–`186k5` | the frame loop's rules (sleep when still or out of sight) |
| Drawing helpers of the live cockpit | `site/v2/flight/` | the look of the display scene, redrawn small |

