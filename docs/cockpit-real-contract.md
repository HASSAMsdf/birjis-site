# The realistic cockpit (phase 2 of «قمرة وحدة»): the working contract

Owner's brief: `docs/COCKPIT-UNIFY-PLAN.md` and the prompt's phase 2 (quoted below). Branch `cockpit-real`, from `cockpit-unify`. Option (ب) was
taken on the owner's word «أبدي بالبرومبت الثاني بدون ما تسألني»: the present model is improved **by code**; no bought model, no model whose
licence is not clear, nothing downloaded into the page. We say plainly that this does not reach an artist's model.

> 1. مجسم القمرة: حافة لوحة مقوسة (glareshield)، لوحة بإطارات الشاشات، مقودين بشكلهم الحقيقي، مقاعد، أعمدة زجاج نحيفة، أبواب وشبابيك جانبية، خامات PBR وإضاءة وظلال ناعمة.
> 2. من عين الطيار: غطاء المحرك مجسم بلون الطيارة، وقرص المروحة يدور ويبين شفاف حسب الدورات، والبوصلة فوگ اللوحة. ارتفاع العين صحيح: المدرج يبين فوگ حافة اللوحة وهو على الأرض.
> 3. أدوات التحكم تتحرك: المقود، الخانق، الخليط، ذراع القلابات، عجلة الموازنة، الدواسات، حسب القيم الفعلية. والضغط عليها بالمجسم يحركها.
> 4. خارج الطيارة: مدرج بخطوطه وأرقامه، أفق واضح، سما بتدرج، أرض مو لون واحد مسطح، وظل للطيارة.
> 5. الأداء: 30 إطار بالثانية على آيباد وموبايل متوسط. حدّث خامات الشاشات 10 إلى 15 مرة بالثانية، مو كل إطار. لا تزيد حجم التحميل الأول.
> الدقة: أماكن الأجهزة والمفاتيح مطابقة للسيسنا 172S بنظام G1000. لا تخترع جهاز أو مفتاح ما موجود بالطيارة. اللي ما تگدر تسويه دقيق اكتبه بقائمة «يحتاج مراجعة» ولا تخمّن.

## Sources (public; facts only, never a copied picture or sentence)
- The aircraft's information manual, 172S NAV III (172SPHAUS): text `…/scratchpad/real/im/nav3.txt` (pages split by form feeds), PDF `…/scratchpad/src-nav3/nav3.pdf`.
  PDF page 203–208 = the panel (Figure 7-2 is page 207, a photograph with 39 numbered items; its key is page 208); 184 = cabin sizes (Figure 6-6);
  189–191 = equipment list with each item's arm; 216–221 = seats, belts, doors, windows; 249–250 = interior lights.
- The older 172S manual (round dials): `…/scratchpad/p8/w3d-r/src/Cessna-Information-Manual-C172S-Skyhawk-Searchable.pdf`, text `…/real/im/im.txt`.
- Our own model of the whole aircraft: `site/v2/viewer/model.js` + `site/v2/viewer/parts/`, sizes in `data/c172s-training-values.json`.
- `TODO-VERIFY.md`, the table of the ten switch groups that stand in the wrong place today.
No company name or logo anywhere (the yoke's badge in the photograph is not drawn). A size taken off the photograph is an estimate: its row in
`data/c172s-training-values.json` keeps `verified: false` and says how it was measured.

## Who owns which file (one lane, one worktree, one branch)
| Lane | Owns | May touch lightly |
|---|---|---|
| R1 cabin | `cabin3d.js`, `glare.js`, a new `mats3d.js` (materials, environment, light), `flyGeom` in `flyframe.js` | `cockpit3d.js`: materials, lights, `hardware` (bezels, housings); `main.js`: `ckLights`/`setTimeOfDay` and one call a frame for the sun |
| R2 controls | `parts3d.js`, a new `drag3d.js` | `cockpit3d.js`: roles, `localOf`, `boxesOf`; `main.js`/`hits.js`/`ui.js`: grabbing a control in the scene |
| R3 panel | `layout.js`, `data/cockpit-controls.json` + `tools/flight/mk_controls.mjs`, the panel's paint, `pfd_av.js` (time window), `hotmap.js` | `cockpit3d.js`: the panel faces, variants; the tests that read places |
| R4 nose and screens | a new `nose3d.js`, `displays.js` (rates) | `cockpit3d.js`: the compass's housing; `main.js`: adding the nose and its update |
| R5 outside | `world.js`, `world_geom.js`, `world_ext.js`, `exterior.js` (shadow) | `main.js`: what the world's update needs |

`geo3d.js` is shared: add functions, change none. Keep edits in a file you do not own small and in one place: five branches are merged after.
What others read stays: `glareSurface(cabin)` (glare.js) is how the compass, the camera frame and the cabin agree; `yokeParts()`/`pedalParts()` keep
returning boxes for picking even when the drawn mesh is a curved one (draw and pick may differ, the pick boxes must cover the drawing).

## Rules
- Cockpit frame: +x right, +y up from the cabin floor, +z towards the pilot, metres. The panel's flat units: u right, v down, `ck.scale` m a unit.
- Every element keeps its id, its behaviour, its hit button and its card. Nothing is removed. Nothing is invented: no switch, dial or lamp the
  aircraft does not have. Cabin furniture (seats, belts, visors, vents, handles) is not a control: no id, no card.
- Quality: `high` (desktop, tablet) and `low` (phones). `low` = plain Lambert or a cheap Standard without environment, fewer segments, no shadow map.
- Budget in the seat: draw calls ≤ 80 high, ≤ 60 low; triangles of cockpit and nose together ≤ 90 k high, ≤ 50 k low (45 k at first; the window corners and the air vents were made rounder near the eye) (today about 12 k, 33 calls with
  the world). Textures are drawn in code (canvas or data), at most 1024 px, 512 on low. The flight bundle grows by at most 25 KB gzip a lane.
- No new library. three's own examples (RoundedBoxGeometry, LatheGeometry, TubeGeometry, PMREM) are allowed when they pay for their bytes.
- No per-frame allocation in the hot path; a matrix or a material changes only when its value changed; the frame is not redrawn when nothing moved
  (the held views sleep: keep it so; the propeller turning is a reason to draw only while the engine runs).
- `prefers-reduced-motion`: no blur or spin that is only decoration (the propeller's disc stands still in brightness, no flicker).
- Night and dusk: the cabin is dark but readable, the lights of `lights.js` (panel, pedestal, standby, chart) still do what their dimmers say.
- Any new Arabic sentence of the page needs its English in `i18n_words.js`; latin letters only on the drawn panel.
- Arabic never appears in 3D textures. Comments and docs in simple English, like the files round them.

## How to look and check (4 cores are shared by everyone)
- `export NODE_PATH=$(npm root -g)`; a quick look: `bash …/scratchpad/real/slot.sh node tools/flight/look.cjs --out <dir> --size desk --shots clean-runway,clean-explore`
  (about 20 s a run; `--no-build` for a second run; sizes desk, ipad, phone, land). **Every** browser run and every full build goes through `slot.sh`
  (two at a time for all lanes together); Node tests do not need it. Look at your pictures with the Read tool and be hard on them: compare with the photograph.
- The final checks are run once, on the merged branch, by the main session (all of `check.sh`). A lane runs only the tests of what it touched.
