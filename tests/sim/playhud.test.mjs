// The play screen's overlay (site/v2/flight/playhud.js, contract docs/cockpit-restore-contract.md §5), the part without a page:
//   node --test tests/sim/playhud.test.mjs
// Where the buttons and the line stand on every stage (against the frame of the seat view, flyframe.js), what the read-outs show, the list of
// keys against the keyboard of controls.js, and an English for every word of it. The clicks, the focus and the looks: tools/flight/look_play.cjs.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hudBoxes, readOut, KEYS, keysHTML, cardHTML, turnHTML, aimX, BTN, EDGE, LINE_SEAT, LINE_OUT, READ_W } from "../../site/v2/flight/playhud.js";
import { mapHTML } from "../../site/v2/flight/map_view.js";
import { KEY_CODES } from "../../site/v2/flight/controls.js";
import { flyFrame, flyGeom } from "../../site/v2/flight/flyframe.js";
import { createLayout } from "../../site/v2/flight/layout.js";
import { createTranslator } from "../../site/v2/flight/i18n.js";
import { WORDS } from "../../site/v2/flight/i18n_words.js";
import { WORDS as C2 } from "../../site/v2/flight/i18n_c2.js";
import { makeParams } from "../../sim/params.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..") + "/", J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const P = makeParams(J("data/c172s-training-values.json")), geom = flyGeom(createLayout(P, J("data/cockpit-controls.json"), { variant: "2023+" }));
const LYING = [[640, 360], [667, 375], [740, 360], [780, 360], [800, 360], [844, 390], [896, 414], [915, 412], [932, 430], [1024, 768], [1180, 820], [1280, 720], [1366, 1024], [1440, 900], [1920, 1080]];
const EDGES = [null, { t: 0, r: 47, b: 21, l: 47 }, { t: 24, r: 0, b: 20, l: 0 }];
const UPRIGHT = [[390, 844], [360, 640], [412, 915], [820, 1180]], EDGES_UP = [null, { t: 47, r: 0, b: 34, l: 0 }];
const NAMES = ["exit", "pause", "hide", "cam", "radio", "map"], LET = /[\u0620-\u065f\u066e-\u06d3]/;
const meet = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test("the corner buttons are 44 px, inside the safe area and clear of each other on every stage, lying or upright", () => {
  for (const [w, h] of [...LYING, ...UPRIGHT]) for (const edge of w > h ? EDGES : EDGES_UP) for (const full of [false, true]) for (const seat of [false, true]) {
    const B = hudBoxes({ w, h, edge, full, seat }), e = { t: 0, r: 0, b: 0, l: 0, ...edge }, on = [...NAMES, "full"].filter((k) => B[k]), at = `${w}x${h} ${JSON.stringify(edge)} full ${full} seat ${seat}`;
    assert.ok(NAMES.every((k) => B[k]), at);
    for (const k of on) {
      const q = B[k]; assert.ok(q.w >= BTN && q.h >= BTN, `${k} ${at}`);
      assert.ok(q.x >= e.l + EDGE && q.y >= e.t + EDGE && q.x + q.w <= w - e.r - EDGE && q.y + q.h <= h - e.b - EDGE, `${k} leaves the safe area: ${at}`);
      for (const m of on) if (m > k) assert.ok(!meet(q, B[m]), `${k} meets ${m}: ${at}`);
    }
    assert.ok(B.exit.x > w / 2 && B.pause.x > w / 2 && B.hide.x > w / 2 && B.cam.x < w / 2 && B.map.x + BTN < w / 2, `the way out right, the camera left: ${at}`);
    assert.ok(B.exit.x > B.pause.x && B.pause.x > B.hide.x && B.cam.x < B.radio.x && B.radio.x < B.map.x, at);
    if (!full) assert.equal(B.full, null, at);
  }
});

test("the full-screen button stands beside the others where there is room, and leaves the runway free where there is not", () => {
  for (const [w, h] of LYING) { const B = hudBoxes({ w, h, full: true, seat: true, aim: aimX(flyFrame({ w, h, top: 0, hand: "left", lens: true, geom })) }); if (w >= 1024) assert.ok(B.full, `${w}x${h}`); }
});

test("the line: one, in the middle, ≤ 300 px from the seat, never over a button nor over the runway's far end", () => {
  for (const [w, h] of LYING) for (const hand of ["left", "right"]) for (const edge of EDGES) for (const seat of [true, false]) {
    const f = flyFrame({ w, h, top: 0, hand, lens: true, geom }), aim = aimX(f), B = hudBoxes({ w, h, edge, full: w >= 1024, seat, aim }), at = `${w}x${h} ${hand} seat ${seat} ${JSON.stringify(edge)}`;
    assert.ok(aim > 0.15 * w && aim < 0.5 * w, `the runway stands left of the middle: ${aim} ${at}`);
    const c = B.mid.x + B.mid.w / 2, L = { x: c - B.lineW / 2, y: B.mid.y, w: B.lineW, h: 28 };
    assert.ok(B.lineW <= (seat ? LINE_SEAT : LINE_OUT) && B.lineW >= 160, `${B.lineW} px: ${at}`);
    for (const k of [...NAMES, "full"]) if (B[k]) assert.ok(!meet(L, B[k]), `over ${k}: ${at}`);
    if (seat) assert.ok(L.x >= aim, `over the runway (${L.x} < ${aim}): ${at}`);
    assert.ok(Math.abs(c - w / 2) < 0.18 * w, `near the middle: ${at}`);
  }
});

test("outside: the read-outs stand under the line, and under the buttons where they would not fit between them", () => {
  for (const [w, h] of LYING) { const B = hudBoxes({ w, h, full: true, seat: false, read: true }), room = B.hide.x - (B.full || B.map).x - BTN; assert.equal(B.drop, room - 2 * EDGE < READ_W, `${w}x${h}`); }
});

test("an upright window: the line goes under the buttons", () => {
  const B = hudBoxes({ w: 390, h: 844, seat: true }); assert.ok(B.low && B.mid.y >= B.cam.y + BTN && B.lineW <= 374, JSON.stringify(B));
});

test("the student's buttons never stand on the compass: beside it, or one on each side", () => {
  const stand = { x: 409, y: 57, w: 106, h: 88 }, base = { w: 844, h: 390, seat: true, aim: 231, stand };
  const c = (B) => B.mid.x + B.mid.w / 2;
  let B = hudBoxes({ ...base, acts: [64, 84] }), l = c(B) + B.dx - 77; assert.ok(!B.split && l >= 515 && l + 154 <= B.hide.x, `both at its right: ${l}`);
  B = hudBoxes({ ...base, acts: [74, 110] }); assert.ok(B.split >= 106 && Math.abs(c(B) + B.dx - 462) <= 1, `one on each side: ${JSON.stringify(B)}`);
  B = hudBoxes({ ...base, stand: { ...stand, y: 180 }, acts: [64, 84] }); assert.equal(B.dx, 0); assert.equal(B.split, 0);   // it stands lower: under the line
  B = hudBoxes({ ...base, seat: false, acts: [64, 84] }); assert.equal(B.dx, 0);                                          // no compass outside
});

test("the read-outs: rounded to a glance, three figures for a heading, a dash for what is not known", () => {
  const T = (r) => readOut(r).map(([, n, u]) => n + u).join(" ");
  assert.equal(T({ ias_kt: 92.4, alt_ft: 1612, hdg_deg: 271.3, rpm: 2384, flaps: 10 }), "92kt 1,610ft 271° 2,380rpm 10°");
  assert.equal(T({ ias_kt: 0, alt_ft: -3, hdg_deg: 359.7, rpm: 0, flaps: 0 }), "0kt 0ft 360° 0rpm 0°");
  assert.equal(T({ ias_kt: NaN, alt_ft: null, hdg_deg: 4.2, rpm: undefined, flaps: "UP" }), "– – 004° – UP");
  for (const [, n, u] of readOut({ ias_kt: 61, alt_ft: 5500, hdg_deg: 90, rpm: 2700, flaps: 30 })) assert.ok(!/[\u0600-\u06ff]/.test(n + u), "Latin figures and units");
});

test("the list of keys has every key of controls.js, each once, and the wheel's words follow «invertPitch»", () => {
  const all = KEYS.flatMap(([codes]) => codes), miss = [...KEY_CODES].filter((k) => !all.includes(k));
  assert.deepEqual(miss, [], "keys of controls.js that the list leaves out");
  assert.equal(new Set(all).size, all.length, "a key twice");
  for (const k of ["KeyP", "KeyC", "KeyM", "KeyR", "KeyH", "KeyF", "Escape"]) assert.ok(all.includes(k), k);
  const up = (h) => /<kbd>↑<\/kbd>.*?<dd>([^<]*)</.exec(h)[1];
  assert.match(up(keysHTML()), /ينزل$/); assert.match(up(keysHTML({ invert: true })), /يصعد$/);
});

test("the cards: what they offer, and «المفاتيح» and «الشاشة الكاملة» only where they are for something", () => {
  const acts = (h) => [...h.matchAll(/data-act="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(acts(cardHTML()), ["resume", "list", "walk", "mute", "settings", "restart", "exit"]);
  assert.deepEqual(acts(cardHTML({ desktop: true, hasFull: true })), ["resume", "list", "walk", "mute", "settings", "keys", "full", "restart", "exit"]);
  assert.deepEqual(acts(turnHTML), ["exit"]);
});

test("every word of the overlay and of the map has its English, none twice with two meanings", () => {
  const tr = createTranslator({ ...WORDS, ...C2 }), src = ["playhud.js", "map_view.js"].map((f) => fs.readFileSync(`${ROOT}site/v2/flight/${f}`, "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "")).join("\n");
  const html = [cardHTML({ desktop: true, hasFull: true }), turnHTML, keysHTML(), keysHTML({ invert: true }), mapHTML].join("\n");
  const said = [...html.matchAll(/>([^<]+)</g), ...html.matchAll(/(?:aria-label|title)="([^"]*)"/g), ...src.matchAll(/"([^"\n<>]*)"/g)].map((m) => m[1].trim()).filter((s) => LET.test(s));
  for (const n of ["إيقاف مؤقت (P)", "كمّل (P)", "إخفاء الأزرار (H)", "إظهار الأزرار (H)", "الكاميرا (C)", "الكاميرا: من الخلف (C)", "الشاشة الكاملة (F)", "الخروج من الشاشة الكاملة (F)", "الراديو (R)", "الخريطة (M)", "خذني إليه", "تم", "أكّد"]) said.push(n);
  const miss = [...new Set(said)].filter((s) => { const e = tr.t(s); return e == null || LET.test(e); });
  assert.ok(said.length > 60, `${said.length} read`); assert.deepEqual(miss, []);
  for (const [ar, en] of Object.entries(C2)) { assert.ok(!LET.test(en), `Arabic in the English: ${en}`); assert.equal(WORDS[ar], en, `joined in i18n_words.js: ${ar}`); }
});
