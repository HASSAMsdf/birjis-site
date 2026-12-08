# Cessna 172 lesson labs: the contract

Every one of the 200 Cessna 172 lessons (E001–E100, P001–P100) has an interactive canvas, like the 274 library lessons.
- 40 labs (parameterised animations) serve all 200 lessons.
- `src/js/186k5-x_c172_labs~map.js` (`window.C7LAB_MAP`) says which lab each lesson uses, with which params and alt text.
- `src/js/186k1-x_c172_labs.js` holds the shared kit (`window.C7LK`) and the reference lab `airframe_map`. Copy its style.
- The labs are generated, not yet human-reviewed content: a lab shows exactly where its lesson's text shows (section 2).

## 1. Files and load order

| file (`src/js/`) | what |
|---|---|
| `186k1-x_c172_labs.js` | kit `C7LK` + `C7LAB.airframe_map` + its English pairs. Loads first |
| `186k2-x_c172_labs~engine-and-systems.js` | 14 labs: engine4, cyl_inspect, mag_runup, induction, oil_system, heat_fire, prop_vib, fuel_system, injection, electrical, instruments, pfd, avionics_net, radio |
| `186k3-x_c172_labs~airframe-and-records.js` | 12 labs: doc_flow, inspect_clock, risk_layers, hardware, sheet_metal, corrosion_ndi, structure, stations_wb, ground_handle, controls, cable_run, gear |
| `186k4-x_c172_labs~flight.js` | 13 labs: forces, aoa_stall, aero_effects, nav, wind_triangle, crosswind, airspace, weather, takeoff, approach, abnormal_flight, airport, vision |
| `186k5-x_c172_labs~map.js` | `window.C7LAB_MAP = { "E001": {lab, params, alt_ar, alt_en}, … }` for all 200 lessons |

App load order (`src/manifest.txt`):
1. `056`/`057` (ltx, nf, LF, LM, lrnColors, the LRN framework, `lrnLabHTML`/`lrnEqHTML`);
2. `108` (DL scenes);
3. `186h` (C7D);
4. `186k1` (the kit), then `186k2`–`186k4` (the labs), then `186k5` (the map);
5. the c7 book register (`186l`), which finishes the stubs.

Each file is one IIFE in `"use strict"`, ES2018 (no `?.`, no `??`, no classes):

```js
(function(){
"use strict";
var WIN=window, K=WIN.C7LK, LAB=WIN.C7LAB, EN=WIN.C7LAB_EN, PI2=Math.PI*2;
K.en({"نظام الوقود":"Fuel system", "الخزان الأيسر":"Left tank" /* every Arabic string this file can draw or return */});
LAB.fuel_system=function(P){
  P=P||{}; var view=P.view||"layout";
  /* build static geometry/tables here, once per lesson, not per frame */
  return {
    ctl:[{k:"lvl",ar:"كمية الوقود",min:0,max:100,step:5,v:80,f:function(v){ return K.nf(v)+" %"; }}],
    tog:[{k:"wat",ar:"ماء في العينة",v:false}],
    pre:[{ar:"خزان ممتلئ",set:{lvl:100}}],
    act:{ar:"خذ عينة",fn:function(st){ st.smp=1; }},
    eq:["usable = total − unusable"],
    init:function(st){ st.ph=0; },             /* ambient state only */
    calc:function(st){ st.left=st.lvl/100; },  /* derived values after any input */
    step:function(st,dt,W,H){ st.ph+=dt; },    /* animation only: never change what ro or a slider shows */
    draw:function(g,W,H,st,C){ /* ... */ },
    ro:function(st){ return [["الوقود القابل للاستعمال",K.ft("fuel.usable")||"—"]]; }
  };
};
})();
```

## 2. The lesson object and where a lab shows

`186l` builds each lesson stub and gives it its lab. `params` are deep-copied for each lesson; only the lab keys are assigned.

```js
const m=C7LAB_MAP[id]; Object.assign(stub, C7LAB[m.lab](JSON.parse(JSON.stringify(m.params||{}))));   // c7lLab, 186l
stub._lab=m; stub.alt=IL.lang==="en"?m.alt_en:m.alt_ar;   // c7lAlt: again on every language change
```

- The search and Meyslon's offline index read `stub._q` («id module module-title»), so a lesson is still found by its id and module.
  - The search (`lrnSearch`, 057) indexes a Cessna lesson's `alt` (the lab description) only where the lesson shows (`c7lShown`). A lesson
    this copy does not show (production drafts, the Claude copy) is found by its title, id and module only. The `il-lang` handler in `186l`
    resets the index (`LIDXC=null`) after `c7lAlt()`, so a shown lesson's description is searched in the language on screen.
- English: `186l` passes `C7LAB_EN` to `c7Extra` (186j, the soft merge) after the stubs are built (a factory registers its pairs when it
  runs). Never `ilExtra` for these pairs: the last writer would win and change airliner English.
- **Where it shows:** exactly where the lesson's text shows, i.e. only when `c7lArt` renders the article: `"inline"` in the owner's
  private review copy, or `"fetch"` after a 200 from `/api/lesson/1/<id>` on a website build that publishes that lesson. The frames for
  `"review"` (production drafts), `"absent"` (the public Claude copy), the lock (acLocked, 401, 402), 404 and errors have no canvas, like
  a locked library lesson (`c7lFrame` keeps `LRN.cv=null`).

- **A paused lab still answers an input:** `c7lLab` wraps `calc` for a lab with a `step`. While the loop is paused (`LRN.play` false),
  each recalc also runs 30 steps of 0.05 s (`c7lSettle`), then puts `st.t` back, so needles and positions reach their new place.
  `step` must therefore be safe to call from `calc` (it already may not change what `ro` or a slider label shows).
- **Return only these keys:** `ctl`, `tog`, `pre`, `act`, `onSet`, `init`, `calc`, `step`, `draw`, `ro`, `eq`.
  - Never return `id`, `ar`, `en`, `mod`, `modT`, `free`, `alt`, `intro`, `note`, `quiz`, `ref`, `show` or `_c7`.
  - Any other key fails `tests/c172_labs_test.js`.
- **Labs are public code.** No lesson body text: short labels only (a few words), no paragraphs and no quiz text.

Framework semantics (from `057`, unchanged):

| key | shape | notes |
|---|---|---|
| `ctl` | `[{k, ar, min, max, step, v, f(v,st)}]` | `v` is the start value, inside `[min,max]`. `f` returns the slider label text (plain text). `st[k]` is set from the slider |
| `tog` | `[{k, ar, v}]` | `st[k]` is a boolean |
| `pre` | `[{ar, set:{…}}]` | `Object.assign(st, set)`, then `onSet(st,"pre")`, then recalc |
| `act` | `{ar, fn(st)}` | one action button; `fn` may change `st` (then recalc and sync run) |
| `onSet` | `(st, key)` | after a slider, toggle or preset |
| `init` | `(st)` | once, after the `ctl`/`tog` start values are written into `st` and `st.t=0` |
| `calc` | `(st)` | after init and after every input. Derive values here |
| `step` | `(st, dt, W, H)` | every frame. `dt` ≤ 0.05 s; `st.t` is advanced by the framework |
| `draw` | `(g, W, H, st, C)` | every frame. The canvas is already cleared with `C.panel` and the DPR transform is set; `W`, `H` are CSS px |
| `ro` | `(st) → [[label, value], …]` | read-outs. 2–7 rows (aim for 3–6) of plain strings (no HTML except `<bdi>`, no `NaN`) |
| `eq` | `["…"]` | formulas shown under the canvas. Plain text: a formula (symbols, short variable names) or an Arabic line with its English pair (`a()`/`T()`), never English prose. `186l` wraps the Latin runs of an Arabic line in `<bdi>` (`c7lEqHTML`) and the box wraps lines on a phone (`.c7leq .eq`, app.html) |

Binding rules from the framework:
- **Only inputs refresh the page.** Slider labels and the `ro` panel are refreshed only after an input, a preset, a toggle or the act button (`lrnSync`), never per frame.
  - So `step` must never change a value that `ro` or a slider shows.
  - Animate private state (`st.ph`, positions) and keep "the lesson state" input-driven.
  - To advance a sequence, use the act button or a slider. The reference lab moves its walker in `step` but changes `st.i` only from inputs.
- **No HTML characters in labels.** `ctl.ar`, `tog.ar`, `pre.ar`, `act.ar` and `eq` lines are pasted into the page as HTML.
  - They must not contain `< > & "` (`tests/c172_labs_test.js` fails them).
  - `ro` strings are inserted as innerHTML too: plain text, optionally `<bdi>…</bdi>`.
- **Keep controls few:** 0–3 `ctl`, 0–3 `tog`, 0–4 `pre`, 0 or 1 `act`, and at least one of them.
  - A step-through lab may have only presets or the act button. With no slider, the tutor's «اقترح تجربة» says so and points to the buttons.

## 3. Facts: the only source of aircraft numbers

Read facts through the kit only. Never touch `C7D.facts` directly (`tests/c172_labs_test.js` fails it).

| call | returns |
|---|---|
| `K.fact(key)` | the C7D entry if `status==="verified"`, else `null` |
| `K.num(key)` | the number, or `null` (not verified, or not a number) |
| `K.rng(key)` | `[lo, hi]` from a verified range like `"40–85"` (also `[v,v]` for a number), or `null` |
| `K.ft(key[, decimals])` | display text `"<value> <unit>"` of a verified fact, or `null` |
| `K.unit(key)` | the unit of a verified fact, or `null` |

Rules:
- **Aircraft numbers come only from verified facts.** A Cessna-specific number (speed, capacity, pressure, limit, weight, station…) is drawn only from these calls.
  - When a call returns `null`, draw the item without a number. Never fall back to a literal.
  - Where a scale or a slider needs a value anyway, the fallback is generic and visibly so: a relative `%` scale, or a round example value
    tagged «مثال» that is **not** the value of any verified fact (`fact||N` with N a verified fact value fails the static check).
  - A unitless verified integer from 1900 to 2100 is a year: `K.ft` writes it as plain digits (2016, not 2,016).
  - `tests/c172_labs_test.js` proxies every fact: reading `.value` or `.unit` of a non-verified fact while a lab runs fails.
- **Allowed without facts:**
  - computed read-outs from slider values with written formulas and physical constants (ISA, g = 9.81, R = 287, γ = 1.4, π);
  - generic sliders (a wrench length, a wind speed, a glide ratio);
  - textbook proportions (rivet head ≈ 1.5 D).
  - Label illustrative values «مثال» or «نسبي» on the canvas.
- **Forbidden:**
  - part numbers;
  - torques, cable tensions, wear or repair limits;
  - anything copied from paid manuals;
  - brand or model designators drawn as text (engine/propeller model, avionics unit codes);
  - airline or manufacturer logos.
- **Facts to avoid** even though verified: `engine.model`, `prop.model` and `cockpit.audio_panel` are product designators. Say «المحرك», «المروحة», «لوحة الصوت».
- **Lab use of facts:** a key a lab reads must be `verified` in `content/facts/c172s.json`; a fact that is not verified is drawn without a number.
- **Aircraft accuracy:**
  - The 172 is high-wing with struts, fixed tricycle gear, and a flat-four air-cooled engine. The 172S is fuel-injected with an auxiliary electric pump. Older 172N/P are carbureted (carb heat, carb ice).
  - The integrated flight deck has no vacuum gyros; vacuum belongs to older aircraft.
  - Check each lab against its lessons (`content/c172/lessons/{engineer,pilot}/<id>.json`, read-only). When unsure, draw it schematically.

## 4. Colours

`C` is `lrnColors()`. Its keys are `bg panel ink muted line accent power fuel hyd ctrl gear sys struct`. Both themes must work (the app has a dark and a light theme).

| key | dark | light | use |
|---|---|---|---|
| panel / bg | #101013 / — | #FFFFFF / #F2EFE7 | canvas background (already filled) |
| ink / muted / line | #FAFAFA / #A1A1AA / #27272A | #18181B / #52525B / #D6D1C4 | text, secondary text, grid |
| accent | #FFB23E | #B86E00 | the focus: the thing the lesson is about now |
| power | #F0705F | #D9503F | heat, exhaust, danger, red limits |
| fuel | #E0A642 | #B7801F | fuel |
| hyd | #52C28A | #2E9E68 | hydraulic / oil / "good" / done |
| ctrl | #5FA4EA | #2F7FD0 | controls, air, cold, x-ray |
| gear | #A98AE0 | #7F5FC0 | gear, brakes |
| sys | #3CC4C6 | #1E9EA0 | electrical, avionics |
| struct | #8A9BA7 | #6B7C88 | structure |

Rules:
- **Theme keys only.** Use `K.mix(a,b,t)`, `K.alpha(c,a)` and `K.surf(C,t)` for tints.
- **Physical colours may be literal:** position lights red/green/white, a red/white glide-slope light, sky/ground in an attitude display, METAR flight-category colours. Keep them few.
- **Do not hard-code dark-only colours.** White text on a light panel is invisible.

## 5. Canvas sizes and layout

The canvas runs from about **340×220** (phone) to about **760×380** (desktop). Check at least 360×230, 360×270, 720×360 and 760×428.
- **Metrics:** `var M=K.m(W,H)` gives:
  - `M.ph` (phone-size);
  - `M.fs` (label size, 10–12.5);
  - `M.sm` (small size, 9–11);
  - `M.pad` (margin);
  - `M.lw` (line width).
  - Derive every size from `W`, `H` and `M`. Never assume a fixed size.
- **Bands**, as in the reference lab, top to bottom:
  1. caption (right, muted);
  2. focus label (and one reason/sub-label);
  3. the drawing;
  4. value chips or a mini chart;
  5. progress dots.
- **Phone:** drop secondary panels (insets, long captions). Keep the drawing, the focus label and the motion.
- **Text bounds:** text never leaves the canvas and is never smaller than 8.5 px (`K.tx`/`K.plate` clamp the size; the test records any
  smaller `fillText`). They shrink text to fit `mw` down to 8.5 px and never cut it, so a text still too wide at 8.5 px overflows: make
  room instead (a second row, a phone layout, a shorter variant of the text), as E027, P095 and P097 do.
- **Overlap:** avoid overlapping labels. Use `K.chips` for rows of values with leader lines.

## 6. Text, RTL and English

- **Draw through the kit.** All text goes through `K.tx(g,s,x,y,{s,w,c,a,b,al,m,mw})` or `K.plate(...)`. These call `ltx(...,{rtl:true})` for Arabic, so Latin runs (units, terms like ATA, VOR, EGT) are isolated correctly. Do not call `fillText`.
- **Arabic is short:** 1–5 words per label.
- **Our own words:** no run of 5 Arabic words in a lab string may repeat the paid Cessna text (lesson bodies, objectives, quizzes, part
  cards, cockpit modes) unless it is public anyway. The labs ship in the public page; the test fails such a run.
- **English pairs:** every Arabic string the lab can draw, return in `ro`, or use as `ctl.ar`/`tog.ar`/`pre.ar`/`act.ar`/`ctl.f` output/`eq` must have an English pair in `C7LAB_EN`, via `K.en({...})` at file load.
  - `186l` runs `c7Extra(Object.entries(C7LAB_EN))` (the soft merge: a key the dictionary already translates differently applies only while the Cessna is on screen).
  - A key the dictionary can only half translate goes to `C7_ALW` (every aircraft). The test fails if such a key is also an airliner text
    in `src/js` (a whole string literal or a « · » piece).
  - In English mode the app translates canvas and page text by exact match.
- **Shapes the translator understands:**
  - an exact string;
  - `"<number> <word>"` and `"<word> <number>"`;
  - `"✓ <word>"`;
  - composites joined with `" · "`, `" — "`, `" | "`, `" / "`, `" – "`, `" + "`, `"، "`, `", "`, `"؛ "` or `": "`, each part having a pair;
  - Latin-only text needs no pair.
  - Build dynamic labels from those pieces (for example `name+" · "+K.ft(key)`). Never build Arabic sentences by concatenating free words.
- **Numbers:** `K.nf(v,d)` (en-US digits). Units in Latin (`psi`, `gal`, `KIAS`, `°`), as the facts give them.
- **Other strings:** the kit already pairs the 100 part names (`K.pn(id)` / `K.pe(id)`) and the 13 group names. Reuse them.
- **Alt text:** `alt_ar`/`alt_en` in the map are the canvas alt texts (`186l` sets `L.alt` for the language on screen).

## 7. Motion and quality bar (the library level)

- **Always alive:** there is visible motion within 2 s without touching anything:
  - flow dashes (`K.flow`/`K.pipe`);
  - turning parts;
  - a pulsing focus (`K.ping`);
  - a walker;
  - needles easing to targets;
  - a token travelling a flowchart.
- **Responsive:** every input visibly changes the drawing within a frame or two. Ease toward targets (`x += (target-x)*min(1,dt*6)`); avoid jumps.
- **One focus at a time,** in `C.accent`. Everything else is calm (muted/struct tints). A reason or warning in `C.power`.
- **Real aircraft:** use the real outline from `C7D.views` via `K.acFit`/`K.ac`/`K.icon`/`K.top` whenever the aircraft appears. Do not draw a generic airliner.
  - Schematics (pipes, wiring, flowcharts) are drawn with kit primitives.
- **Readable at 360×230:** big shapes, few labels, strong contrast in both themes.
- **Formulas:** what `eq` states is what `calc`/`draw` computes.

Performance (the machine and phones are modest):
- **Light frames:** no allocation storms per frame. Build Path2D, tables and strings once (in the factory or `init`) and reuse them; the kit caches colours and aircraft geometry.
- **Budget:** a typical frame should cost under 2 ms at 720×360; `tests/c172_labs_test.js` reports the worst frame of the 200 lessons in the app and fails above a sane cap.
- **No timers:** no `setTimeout`/`setInterval`/`requestAnimationFrame`. The framework drives `step`/`draw`.
- **Sandboxed:** no DOM (beyond the given `g`), no `fetch`, no storage, no `addEventListener`, no `innerHTML`, no `eval`.

## 8. The kit (`window.C7LK`, in `186k1-x_c172_labs.js`)

**Text and drawing primitives**

| function | purpose |
|---|---|
| `en(obj)` | add English pairs |
| `cl(v,a,b)`, `nf(v,d)`, `ar(s)` | clamp, en-US number, "is Arabic" |
| `ltr()` | true when the app is in English (reads `IL.lang`). A drawing is never mirrored, but a list whose lines start with a mark (a check circle, a pointer beside the current line) mirrors its x positions with it, so its lines start from the left in English (risk_layers checklist, P071) |
| `fact`, `num`, `rng`, `ft`, `unit` | verified facts (section 3) |
| `mix(a,b,t)`, `alpha(c,a)`, `surf(C,t)` | colours |
| `m(W,H)` | layout metrics |
| `tw(g,s,size,weight,mono)` | measure text |
| `tx(g,s,x,y,o)` | text via ltx. `o`: `s` size, `w` weight, `c` colour, `a` `"left"\|"right"\|"center"`, `b` baseline, `al` alpha, `m` mono, `mw` max width (shrinks to fit) |
| `plate(g,s,x,y,C,o)` | label on a rounded plate → `{x,y,w,h}`. `o`: `s`, `w`, `c`, `line`, `bg`, `a`, `box:[x0,x1]`, `mw`, `m` |
| `chips(g,items,y,C,{s,box})` | a row of value chips with dashed leaders, pushed apart, never overlapping. `items [{t,x,ay,on}]` |
| `rr(g,x,y,w,h,r)` | rounded-rect path |
| `arrow(g,x1,y1,x2,y2,c,w,head)` | arrow |
| `flow(g,pts,t,c,w,{dash,gap,v,al})` | moving dashes along a polyline |
| `pipe(g,pts,C,col,w,t,{empty,v})` | casing + fluid + flow |
| `dots(g,n,i,x,y,C,{seen,gap})` | progress dots |
| `dial(g,cx,cy,r,C,o)` | round gauge. `o`: `min`, `max`, `v`, `a0`, `a1`, `arcs:[[lo,hi,colour]]`, `red`, `major`, `minor`, `lab(v)`, `title`, `unit` |
| `ping(g,x,y,r,t,col)` | pulsing "look here" ring |
| `tick(g,x,y,r,C)` | done tick |

**Aircraft drawing**

| function | purpose |
|---|---|
| `geo(view)` | cached geometry of `C7D.views.side` (nose left, ground `gy`) or `.plan` (nose up, left wing on the viewer's left) |
| `frameOf(view,ids,side,pad)` | view-unit box of some parts |
| `acFit(view,box,{frame,flip,ax,ay})` | → `T` with `T.X(vx)`, `T.Y(vy)`, `T.s` px per unit |
| `ac(g,T,C,{hi:{id:colour},hs:{id:"L"\|"R"},ha,int,keep,ids,fill,line,al})` | the real outline; highlight; x-ray |
| `pc(T,id,side)`, `pb(T,id,side)` | part centre / box in px |
| `icon(g,x,y,len,pitch,C,{flip,gear,prop,al})`, `iconGround(len)` | small side silhouette (flight-path labs) |
| `top(g,x,y,len,hdg,C,o)` | small top silhouette (navigation, crosswind, pattern) |

**People and parts**

| function | purpose |
|---|---|
| `person(g,x,y,h,C,{ph,dir,torch,vest,al})` → hand `[x,y]` | standing person |
| `torch(g,hx,hy,tx,ty,r,C,a)` | torch beam from the hand |
| `personTop(g,x,y,r,a,C,o)` | person seen from above |
| `pn(id)`, `pe(id)`, `ata(id)`, `grp(id)`, `gn(letter)`, `interior(id)` | part names and data (100 parts, generic names) |

Lab files may add private helpers inside their own IIFE. A helper useful to every lab goes into the kit (`186k1`).

## 9. Tests

```
npm run test:labs        # node tests/c172_labs_test.js, after npm run build && node tools/pages/review_book.mjs
```

`tests/c172_labs_test.js` (in `check.sh`):
- a static audit of the five files: classic ES2018 (acorn), no `fetch`, `XMLHttpRequest`, `document.`, timers, `requestAnimationFrame`,
  storage, `</script`, `<!--`; the only globals written are `window.C7LK`, `C7LAB`, `C7LAB_EN` and `C7LAB_MAP`;
- no English pair registered from inside `ro`, `draw`, `step` or their helpers (the books merge `C7LAB_EN` once, at load);
- every map entry names a defined lab and carries both alt texts;
- the private review copy `dist/review/atlas.html` in one browser: each of the 200 lessons opens with its lab (canvas drawn at its size
  and at 360x203, the framework's sliders, buttons and readouts within the limits of section 2), plays 40 frames without changing a
  readout or a slider label, the real `lrnLoop` advances it, no lab reads a fact that is not verified, no console or page error, the
  worst frame time reported; then in English: no Arabic drawn or left in the controls and readouts, and nothing joins `IL.miss`.
- the checks added by the fixer run (2026-12-05):
  - formula lines: no English prose in an Arabic `eq` line (vm run); at 390 px every formula line fits its box, Arabic and English;
  - a paused lab: a slider end, a toggle or a preset changes the canvas while paused. The inputs that legitimately draw nothing until
    their own step or moment are listed in `QUIET`: E094 slider `rate`, P033 slider `tgt`, P064 slider `stn` and toggle `err`, P066
    toggle `cl`, P100 slider `bk`;
  - English sweep: each toggle, the act button up to 11 times, every slider end and preset, with play after each: nothing Arabic drawn;
  - font floor: no canvas text under 8.5 px;
  - numbers: the static `fact||N` check, a vm run with every fact unverified and one with every fact perturbed (a fact value with its
    unit drawn without the fact fails); a year fact reads as a year;
  - words: the 5-word overlap guard against the paid text; the `C7_ALW` guard;
  - search: in the review copy a lab description finds its lesson in Arabic and, after a language switch, in English
    (`tests/c172_app_test.js` checks the website copy leaves hidden lessons' descriptions out).
- `LABS_IDS=E030,P018 node tests/c172_labs_test.js` runs the browser part for those lessons only (while fixing a lab).

`tests/c172_app_test.js` drives eight lessons by hand (sliders, toggles, presets, act, play/pause, English canvas and controls, no
sideways scroll, 390 and 1280 px), checks that a frame lesson and another tab stop the loop, and that the review, absent and lock frames
carry no canvas. `tests/regression.js` checks the canvas after a 200 and its absence after 401/402/404/no answer;
`tests/review_book_test.js` checks E001's lab in `dist/review/atlas.html`.

Done means all of these for a changed lab:
1. `npm run test:labs` passes.
2. You **looked at** the lab at 360 px and on a desktop, dark and light, Arabic and English: readable, correct, the motion is real.
3. Each lesson's drawing matches its lesson JSON (`content/c172/lessons/{engineer,pilot}/<id>.json`).

## 10. Reference lab: `airframe_map` (16 lessons)

`P = {mode, view, zoom, cap, int, start, chapters, stops}` (see the lab's factory in `186k1`).

**Modes:**
- `seq` (a mechanic walks to each part and lights it with a torch);
- `walk` (the preflight walk-around in plan view with waypoints);
- `ata` (ATA chapters coloured, the current one pinging);
- `hot` (a lens on corrosion/fatigue spots with the reason);
- `lights` (position-light sectors, strobes and beacon around an observer, with an inset of what the observer sees).

**What to copy:**
- the bands;
- one accent focus with a dashed leader to it;
- verified values as chips;
- ambient motion that never changes `st.i` (the stop changes only from the slider or the act button);
- `ro` rows built from the same pieces as the canvas;
- every string paired in `K.en`.
