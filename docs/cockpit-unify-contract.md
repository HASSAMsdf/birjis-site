# One Cessna cockpit: technical contract (phase 1)

Plan for the owner: `docs/COCKPIT-UNIFY-PLAN.md`. This file is the interface between the app shell (lane B), the flight core (lane A) and
the touch controls / camera (lane C). Words shown to the user are simple Arabic; code, ids and comments English.

## 1. The frame
- The app shows the flight page in ONE `<iframe>` (`#ckLive iframe`), made at the first visit to the cockpit and kept (never moved in the
  DOM, never reloaded) until the page is left. Claude copy: `fetch("flight.html")` → text → `Blob` URL (the viewer's `frame-src blob: data:`
  refuses a page address; a blob frame keeps localStorage, hash and pushState). Website: `src="/c172/flight/?embed=1"`.
- The frame knows it is embedded by `window.BJ_EMBED` (set by a `<script>` that the app puts first in `<head>` of the blob's text) or by
  `?embed=1`. Then the page's own header, h1, notice, toolbar and footer are not shown and `document.documentElement` has class `emb`.
- Embedded, the page never touches `history` or `location`: `NAV` in `site/v2/flight/nav.js` = the browser's history when standalone, a
  small stack in memory when embedded.
- Standalone (`flight.html`, `/c172/flight/`) without `?solo=1` goes to the app at the same place (table 3). `?solo=1` keeps the page as
  a page of its own: the browser tests use it.

## 2. Calls
App → frame (same origin, after `ready`): `frame.contentWindow.__ck`
| call | what |
|---|---|
| `show(route)` | shows the cockpit there and starts drawing. The scene, the switches, the levers and the aircraft are kept: a route changes only what it names |
| `hide()` | stops drawing and the sounds, pauses a flight (as a hidden browser tab does); nothing is freed |
| `theme("dark"\|"light")` | the app's theme |
| `lang("ar"\|"en")` → the language now on | the app's language, at any time, before the scene or over it; without an argument it only answers. See below |
| `state()` | `{ view, start, mission, held, paused, ready }` |

`route = { view, start?, mission?, hl?, panel?, screen? }`
- `view`: `"explore"` | `"fly"` | `"check"`. Missing = the last one.
- `start`: an id of `freeStarts()`; `mission`: an id of `data/missions.json`. Only with one of these does the aircraft go somewhere else.
- `hl`: hotspot ids of `content/c172/cockpit.json` (or control ids): lit, the camera frames them, the first one's card opens.
- `panel`: `"classic"`: `hl` names round dials; `site/v2/flight/hotmap.js` gives where the G1000 cockpit shows the same reading, and one line says so.
- `screen`: `"scenarios"` | `"missions"` | `"logbook"`: that list over the held scene.

The page in English (`site/v2/flight/i18n.js`, the words `i18n_words.js`): the page is written in Arabic and stays so in the code.
- `lang("en")` puts the English over the Arabic of the page's DOM (texts, `aria-label`, `title`, `placeholder`, `aria-valuetext`, `alt`) and one
  MutationObserver does the same with what comes later; `.fl-app` and what has `dir="rtl"` in it are `dir="ltr" lang="en"`, the stage is ltr as
  before. `lang("ar")` gives every word, attribute and node order back as it was. Until the first `lang("en")` nothing of this runs.
- Where the English comes from: `i18n_words.js` for the code's own words (`{1}` a hole, `{1#}` a hole without Arabic), the data's own `*_en`
  (controls, instruments, missions, world, facts' `value_en`), and for the subscriber's texts the `*_en` beside each text in the same gated
  answer (`I18N.learn(modes)`): never in the code. A text without an English stays Arabic, `lang="ar" dir="rtl" data-only-ar`, and the drawer
  has one line, «Some texts are in Arabic only for now.», while such a text is on the screen.
- A new Arabic sentence in `site/v2/flight/*.js` or `sim/*.js` needs its English in `i18n_words.js`: `node --test tests/sim/i18n.test.mjs` names the
  ones without. Code that compares or reads back a text of the DOM (`textContent`) would read English: keep the value in a variable or `data-*`.
- The page alone (`?solo=1`) takes `localStorage["birjis-lang"]`, the app's stored choice; in the frame only the app says.

Frame → app: `parent.postMessage({ bj: "ck", ev, ... }, "*")`; the app checks `event.source`.
`ready` · `view` `{ view }` (the switch was pressed inside: the app marks its tab) · `exit` (the way out was pressed) · `go` `{ to }` (a link to
another page of the site: lessons, account, app) · `lost` (WebGL lost or missing: the message is shown inside the frame, nothing to do).

## 3. Addresses of the app
`#c172-cockpit` explore · `#c172-fly` fly · `#c172-fly-<start>` · `#c172-mission-<id>` · `#c172-scenarios` · `#c172-logbook`; website also
`/?ac=c172&tab=ckpt|fly` with `&hl=`, `&panel=`, `&start=`, `&mission=`. Old `flight.html#cockpit`, `#fly-<start>`, `#play-<id>`, `#mission-<id>`,
`#missions`, `#logbook` go to these.

## 4. The one scene (lane A)
- `openCockpit()` builds the scene once, always with the world, the outside cameras, the controls, the sounds, the radio, the walk-around and
  the mission elements (hidden while no mission). `setPlace({ start | mission })` changes the start or the mission on the same scene.
- `S.view` on `.fl-app[data-view]`. The aircraft moves only in `fly`: in every other view `loop.hold(true)`: the systems, the engine and the
  displays go on, the flight model stands still where it is, on the ground or in the air; back in `fly` it goes on from there, with no
  jump of attitude, speed, altitude or autopilot command. Switching views changes no switch, lever or knob.
- First opening: start `lineup` (on the runway, engine running, battery and avionics on, both screens on), view as asked.
- `ramp_cold` is the scenario «تشغيل من الصفر»: not among the free flights; opens in `check`. While both screens are dark in a scene without a
  mission, one short hint says which switches to turn on, in order, with «أرني» that frames them.
- `quiz`, `sim`, `fail` stay in the drawer's tabs. On the ground and held, `sim` has its sliders as on the old cockpit screen; else live.

## 5. The screen (lane A: bar, drawer, cards; lane C: `.fl-ctl*`, camera)
- The scene fills the frame. Over it one bar: the switch «استكشاف | طيران | قائمة الفحص» at the start side; at the end side icon buttons:
  pause (fly), camera (fly), touch controls on/off (fly, touch or on demand), «اللوحة» (the drawer). Everything else is in the drawer:
  scenario, views of the cockpit, mode tabs, radio, walk-around, sound, settings, panel version, notice.
- The drawer is closed at first on phones and tablets (and open only if the user left it open on a wide desktop). Landscape: at the start
  side, `min(25%, 340px)` wide, it pushes the scene (nothing under it). Portrait phone: a sheet from below, at most 45 % of the height.
- A control's card with the drawer closed: a floating card on the half of the scene away from the control, never over it; in `fly` a simple
  switch shows only a short line (its name and new position), no card.
- A short frame (height ≤ 480 px: a phone on its side): the app hides its own bars, so the bar has the way out («رجوع»).
- Every button ≥ 44 px, no button over another, no cut text at 390×844, 1180×820, 1440×900 (frame = the space between the app's bars).
- Styles use the tokens of `base.css`; no new colour, radius or font size outside them.

## 6. Touch controls and camera (lane C)
- Small, about half see-through, in the two lower corners and the lower edge; hidden by the one bar button (`S.ctl.setShown(on)`, remembered).
- They never cover the PFD, the MFD, nor the runway ahead: the test measures the projected rectangles of both displays and the area of the
  windshield above the glareshield, on the three sizes, in `fly`, camera `eye`.
- `eye` in `fly` shows both the runway (above the glareshield) and the PFD whole on every size; in landscape the MFD too.
- Portrait works: no «أدر الهاتف» screen anywhere.

## 7. The flag
`C7_FLAT` (`src/js/000-visible.js`): `?flat=1` or `localStorage["birjis-flat"]="1"`. On: the old flat cockpit, the old Cessna flight and its strip, as
before this branch (their tests run with it). Off (default): no way to them. The website's `/c172/cockpit/` goes to the app unless `?flat=1`.
Copies of the app without the flight page (`dist/app`, `dist/review`) have no 3D cockpit: they keep the old one.
