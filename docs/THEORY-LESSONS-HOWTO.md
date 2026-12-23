# How a library lesson is rewritten for the Cessna 172 (prompt 5)

For whoever writes the next batch. The list of lessons and what each one needs: `content/legacy/lesson-class.json` (`work`; «ERROR TO FIX» is a real mistake in the old text or code and must be corrected). Lessons 0-4 of `itf` (`src/js/057-p6a~framework.js`) are the worked example: read them first.

## What never changes
- The lesson's place in its book, its titles `ar` and `en`, the number and order of its quiz questions, the control keys (`k`) that are kept. Saved progress and the paid-text split find a lesson by them.
- Quiz questions may be reworded for the Cessna; the question must still test the same idea, and `a` stays the index of the right answer.
- No lesson, feature or translation is deleted. Something that fits no light aircraft (wave drag, autoland…) leaves the lesson only if the Cessna version teaches the idea without it.
- The airliners' own data (`LAC`, `GEO`, parts) and other lessons are not edited. No manufacturer or operator names anywhere; «السيسنا» / «سيسنا 172S» is the aircraft's name in the texts.

## Numbers
- Every Cessna number comes from `content/facts/c172s.json`, `content/facts.d/*.json` or `data/c172s-training-values.json`, or is computed from them with the formula in a code comment. Read the `condition` of each value. A value with `verified: false` or status `needs_review` is not presented as a manual figure: say «تقريباً» / «مثال» or leave it out. No source, no number.
- Limits stay as printed (KIAS with KIAS, not converted). Say which speed it is: مؤشرة / معايرة / حقيقية.
- No torque values, tensions, part numbers or wire sizes; the student is sent to the aircraft's manual.
- `LCS` in `src/js/056-p6a.js` holds the constants of the performance labs (wing area, span, weight, drag, power, ceiling, highest C_L). A lab of a rewritten lesson reads `LCS`, never `lac()`. `lcsIas(kcas)` turns calibrated into indicated speed (flaps up). A new shared constant goes in `LCS` with its source in the comment above it; one lane at a time edits that line, so put a constant only your lesson needs in your own file.
- Slider ranges fit the Cessna (true airspeed about 20-84 m/s, altitude 0-4,260 m), and the lesson opens on a sensible Cessna case.

## What the fact-checkers keep finding (61 lessons so far): check these before you finish
- **Speeds.** A ratio to the stall speed (1.3 V_s) holds only between calibrated speeds: 61 KIAS is 64 KCAS = 1.33 × 48 KCAS, not 61/40. Every speed on a slider, reading or preset says whether it is true, calibrated or indicated. A hot or high day raises the true lift-off speed only; the indicator reads the same.
- **An estimate is not a manual figure.** Drag polar, L/D under power (11), propeller efficiency (0.80 is assumed), thrust, friction, braking, tail areas: say «تقديري» in the lesson, not only in a code comment. If a lab was tuned to a table, do not offer the table as an independent check of it.
- **Where the lab leaves the manual, say by how much** (the propeller curve gives a top speed 3-6 kt low at altitude).
- **Power.** 180 hp only at 2,700 RPM. The propeller is fixed pitch: 2,300-2,400 RPM at full throttle standing still, less than rated in the climb. Its efficiency rises to one speed and falls beyond it.
- **Limits come with their conditions.** Normal category: +3.8/−1.52 g, bank 60° at most, no aerobatics. Utility (+4.4/−1.76 g, spins): 2,200 lb, rear seat and baggage empty. Spin recovery in the manual's order (idle, ailerons neutral, full opposite rudder, then the wheel forward). Demonstrated crosswind 15 kt. A slider that can pass a limit shows a warning there.
- **The true reason for a rule** (the aft CG limit is there for stability and stall recovery, not for tipping on the ground).
- **Two editions of the manual differ.** NAV III (2005, rev. 3) prints main tyres 42 psi, the 2004 book 38. Loading arms in both: front 37, rear 73, baggage A 95, B 123; main wheels 58.2 in, nose −6.8 in. Our cockpit is the NAV III one.
- **Words.** «طائرة المروحة», never «طائرة مروحية» (helicopter). «دفة الارتفاع» / «الرافع», never «المصعد». «انهيار» only for the aerodynamic stall. «الارتفاع الضغطي» for a pressure-altitude slider.
- **English.** Run `npm run build` and `node tests/security_test.mjs` before each commit: an ordinary sentence can repeat a paid cockpit text word for word, and then it must be reworded. A reading that joins a number to Arabic words needs a pattern for each of its forms.

## Drawing and controls
- An aircraft in side view: `lplane(g,cx,cy,size,pitch,C,{c7:1})` always draws the Cessna. Other views: draw a simple high-wing light aircraft (see lesson `itf` 4 for the view from behind). A chain, engine or panel must look like the Cessna's (one piston engine, fixed pitch propeller, cables and pulleys, no hydraulics except the brakes, no pressurisation, no bleed air, fixed gear with a steering nose wheel).
- Canvas labels: `ltx(g,text,x,y,{c,s,w,a,rtl,m,bg})`; `rtl:true` for Arabic, `bg:C.panel` puts a plain ground behind a label. Do not put a parenthesis with a number inside an Arabic canvas label (it turns round); write «85 عقدة: …» instead. A label must not join a changing number to Arabic words unless you also give its pattern in English.
- `show:{ar:"اعرض … على الطائرة",c7:["wing_flaps"]}`: ids of `content/catalog/parts.json` (files of `content/c172/parts/`). Every rewritten lesson that had a button keeps one.
- Simple Arabic, short sentences, the same voice as the first five lessons. Western digits. The disclaimer and legal lines stay.

## English
- One file per book: `content/legacy/lessons-en.d/<book>.json`, `{"lessons":{"itf:2":{"en":[[Arabic, English],…],"pat":[["… {0} …","… {0} …"]]}}}`. A pair for **every** changed or new Arabic text: a paragraph, a note, a question, each choice, the explanation, a control or button label, a reading's name or worded value, a canvas label. The Arabic must be letter for letter as in the source. Unchanged texts keep their old English. `old` is written by the tool.
- Never use `ilExtra` for a lesson's text: that would leave paid text in the public page.

## The loop (about 10 seconds)
In a fresh folder run `npm run build` once first (30 seconds).
```
npm run lessons:quick                                             # build, extract the paid texts, English, the Claude copies, check the pairs
node tests/cessna_lessons_test.js rds:0,rds:1                     # your lessons: readings, drawing, English, the button
node tools/legacy/lesson_shots.cjs <folder> rds:0,rds:1:x=50      # look at the drawings, both languages; add --page for the whole article
```
Look at every picture. After the batch: `"done": true` for its lessons in `lesson-class.json`, `node tools/legacy/lesson_class.mjs`, then the full checks.
