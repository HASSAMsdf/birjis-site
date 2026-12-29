// node tests/sim/index.mjs : site/v2/flight/settings.js (step L1b, decision ق125): the local key birjis-flight-settings, its
// defaults and choices, a corrupt value ignored and never overwritten until the player changes a setting, another version's
// value never overwritten at all (review F5), no other key ever touched (the old atlas-, birjis-, bw- keys), and a storage that
// throws.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { SETTINGS_KEY, DEFAULTS, CHOICES, ALPHA, sanitize, parseSettings, mergeSettings, serialize, createSettings, settingsNote, PADS_MAX } from "../../site/v2/flight/settings.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
// a storage like localStorage's (strings), with a log of the writes
function fakeStorage(init = {}) {
  const m = new Map(Object.entries(init)), writes = [];
  return { m, writes, get: (k) => (m.has(k) ? m.get(k) : null), set: (k, v) => { writes.push(k); m.set(k, String(v)); return true; } };
}
const OLD = { "atlas-fly-best": '{"x":1}', "birjis-xp": '{"aw":{"c7land:c172":3}}', "birjis-v2-progress": '{"flight":{"a":1}}', "bw-tab": "parts", "birjis-ck-var": "2023+" };

test("the key, the defaults and the choices", () => {
  assert.equal(SETTINGS_KEY, "birjis-flight-settings");
  assert.deepEqual({ ...DEFAULTS, pads: {} }, { v: 1, hand: "right", overlay: true, yokeSens: "normal", invertPitch: false, autoRudder: true, gamepad: true, pads: {}, volume: 0.8, muted: false, quality: "auto", time: "day", aids: "all", yokeSide: "left", btnSize: "normal", btnAlpha: 0.62 });
  assert.deepEqual(CHOICES.hand, ["right", "left"]); assert.deepEqual(CHOICES.yokeSens, ["low", "normal", "high"]); assert.deepEqual(CHOICES.quality, ["auto", "low", "high"]);
  assert.deepEqual(CHOICES.time, ["day", "dusk", "night"]);
  assert.deepEqual(CHOICES.aids, ["all", "some", "none"]);
  assert.deepEqual(CHOICES.yokeSide, ["left", "right"]); assert.deepEqual(CHOICES.btnSize, ["small", "normal", "large"]); assert.deepEqual([...ALPHA], [0.35, 0.95]);
  // the settings module touches no storage but its own key: no other key name in its code
  const code = fs.readFileSync(ROOT + "site/v2/flight/settings.js", "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const k of ["atlas-", "bw-", "birjis-v2-progress", "birjis-notes", "indexedDB", "removeItem", "clear()"]) assert.ok(!code.includes(k), k);
});

test("sanitize: every field checked, a bad one takes its default and is named; gamepad maps kept only when sound", () => {
  const { settings, bad } = sanitize({ hand: "left", overlay: false, yokeSens: "fast", invertPitch: "yes", volume: 1.5, muted: true, quality: "high", extra: 1,
    pads: { "Pad A": { pitch: 3, roll: 2, rudder: -1, throttle: 99, x: 1 }, "": { pitch: 1 }, "Pad B": "x" } });
  assert.equal(settings.hand, "left"); assert.equal(settings.overlay, false); assert.equal(settings.muted, true); assert.equal(settings.quality, "high");
  assert.equal(settings.yokeSens, "normal"); assert.equal(settings.invertPitch, false); assert.equal(settings.volume, 0.8);
  assert.deepEqual(settings.pads, { "Pad A": { pitch: 3, roll: 2, rudder: -1 } });
  assert.deepEqual(bad.sort(), ["invertPitch", "pads", "volume", "yokeSens"]);
  assert.ok(!("extra" in settings));
  const many = Object.fromEntries(Array.from({ length: PADS_MAX + 3 }, (_, i) => [`p${i}`, { pitch: 1 }]));
  assert.equal(Object.keys(sanitize({ pads: many }).settings.pads).length, PADS_MAX);
  assert.deepEqual(sanitize(null).settings, sanitize({}).settings);
  // the time of day (ق164): one of the three, else the default and named; a v:1 key written before it existed reads "day"
  assert.equal(sanitize({ time: "night" }).settings.time, "night");
  assert.deepEqual(sanitize({ time: "noon" }).bad, ["time"]); assert.equal(sanitize({ time: "noon" }).settings.time, "day");
  assert.equal(sanitize({ v: 1, hand: "left", quality: "low" }).settings.time, "day");
  // the missions' aid level (ق175): one of the three, else the default and named; a v:1 key written before it existed reads "all"
  assert.equal(sanitize({ aids: "none" }).settings.aids, "none");
  assert.deepEqual(sanitize({ aids: "most" }).bad, ["aids"]); assert.equal(sanitize({ aids: "most" }).settings.aids, "all");
  assert.equal(sanitize({ v: 1, hand: "left", time: "night" }).settings.aids, "all");
  assert.equal(parseSettings(JSON.stringify({ v: 1, time: "dusk" })).state, "ok");
});

// the controls of a flight played over the whole screen (docs/cockpit-restore-contract.md §5): three fields more in the same v:1 object
test("yokeSide, btnSize and btnAlpha: absent = the default, a bad value = the default, and the old hand stays in the file beside them", () => {
  const old = '{"v":1,"hand":"right","overlay":true,"yokeSens":"high","volume":0.5,"future":{"a":1}}';   // a key written before they came
  const o = parseSettings(old);
  assert.equal(o.state, "ok"); assert.deepEqual([o.settings.yokeSide, o.settings.btnSize, o.settings.btnAlpha], ["left", "normal", 0.62], "a stored right hand does not move play's yoke");
  assert.equal(o.settings.hand, "right"); assert.equal(o.settings.yokeSens, "high"); assert.equal(o.settings.volume, 0.5);
  for (const [k, bad] of [["yokeSide", ["up", 1, null, "Left"]], ["btnSize", ["huge", 2, ""]], ["btnAlpha", [0.34, 0.96, "0.5", NaN, null, true]]]) for (const x of bad) {
    const r = sanitize({ hand: "left", [k]: x });
    assert.equal(r.settings[k], DEFAULTS[k], `${k}: ${x}`); assert.deepEqual(r.bad, [k]); assert.equal(r.settings.hand, "left", "the rest is kept");
  }
  for (const x of [0.35, 0.5, 0.95]) assert.equal(sanitize({ btnAlpha: x }).settings.btnAlpha, x);
  // the player's change: written beside what was there, v 1 still, the unknown field and the old hand too
  const st = fakeStorage({ ...OLD, [SETTINGS_KEY]: old }), store = createSettings({ storage: st });
  assert.deepEqual(st.writes, []);
  store.set({ yokeSide: "right" }); store.set({ btnSize: "large", btnAlpha: 0.8 }); store.set({ btnAlpha: 2 });
  const w = JSON.parse(st.m.get(SETTINGS_KEY));
  assert.deepEqual([w.v, w.hand, w.yokeSide, w.btnSize, w.btnAlpha, w.future, w.yokeSens], [1, "right", "right", "large", 0.8, { a: 1 }, "high"]);
  assert.deepEqual([createSettings({ storage: st }).get().yokeSide, createSettings({ storage: st }).get().btnAlpha], ["right", 0.8], "read again the next time");
  for (const [k, v] of Object.entries(OLD)) assert.equal(st.m.get(k), v, `${k} untouched`);
});

test("parseSettings: absent, ok, fixed, corrupt, another version", () => {
  assert.equal(parseSettings(null).state, "absent"); assert.equal(parseSettings("").state, "absent");
  assert.equal(parseSettings('{"v":1,"hand":"left"}').state, "ok");
  assert.equal(parseSettings('{"v":1,"hand":"left"}').settings.hand, "left");
  const f = parseSettings('{"v":1,"hand":"up","muted":true,"future":{"a":1}}');
  assert.equal(f.state, "fixed"); assert.equal(f.settings.hand, "right"); assert.equal(f.settings.muted, true); assert.deepEqual(f.extra, { future: { a: 1 } });
  for (const t of ["{", "[1,2]", "42", '"x"', "null", "true"]) assert.equal(parseSettings(t).state, "corrupt", t);
  assert.equal(parseSettings('{"v":2,"hand":"left"}').state, "other");
  assert.equal(parseSettings('{"v":2,"hand":"left"}').settings.hand, "right", "another version: the defaults");
  assert.equal(parseSettings('{"hand":"left"}').state, "other", "no version: not ours");
});

test("mergeSettings and serialize: a bad value in a change is ignored; the unknown fields go back as they were", () => {
  const cur = sanitize({ hand: "left" }).settings;
  assert.equal(mergeSettings(cur, { hand: "up" }).hand, "left");
  assert.equal(mergeSettings(cur, { muted: true }).muted, true);
  assert.equal(mergeSettings(cur, { volume: -1 }).volume, 0.8);
  const t = JSON.parse(serialize(mergeSettings(cur, { muted: true }), { future: 7, hand: "x" }));
  assert.equal(t.future, 7); assert.equal(t.hand, "left", "the known fields win over an extra of the same name"); assert.equal(t.v, 1);
});

test("createSettings: nothing written on load (absent, ok, fixed, corrupt, other); the player's change writes the whole value once", () => {
  for (const raw of [undefined, '{"v":1,"hand":"left"}', '{"v":1,"hand":"up"}', "{not json", "[1,2]"]) {
    const st = fakeStorage({ ...OLD, ...(raw === undefined ? {} : { [SETTINGS_KEY]: raw }) });
    const store = createSettings({ storage: st });
    store.get(); store.get();
    assert.deepEqual(st.writes, [], `no write on load: ${raw}`);
    assert.equal(st.m.get(SETTINGS_KEY), raw, "the stored value left byte for byte");
    let told = null;
    store.onChange((s) => { told = s; });
    const s = store.set({ autoRudder: false });
    assert.equal(s.autoRudder, false); assert.equal(told.autoRudder, false); assert.equal(store.saved, true);
    assert.deepEqual(st.writes, [SETTINGS_KEY], "one write, to its own key only");
    const back = parseSettings(st.m.get(SETTINGS_KEY));
    assert.equal(back.state, "ok"); assert.equal(back.settings.autoRudder, false);
    if (raw === '{"v":1,"hand":"left"}') assert.equal(back.settings.hand, "left", "the rest kept");
    for (const [k, v] of Object.entries(OLD)) assert.equal(st.m.get(k), v, `${k} untouched`);
  }
  // reset: the defaults, written (a player's action)
  const st = fakeStorage({ [SETTINGS_KEY]: '{"v":1,"hand":"left","future":1}' });
  const store = createSettings({ storage: st });
  assert.equal(store.state, "ok");
  const d = store.reset();
  assert.equal(d.hand, "right");
  assert.equal(JSON.parse(st.m.get(SETTINGS_KEY)).future, undefined, "reset drops the extras too");
});

// review F5: a value of another version (a newer game, or an object without our v) is read-only: the player's changes hold
// for the session and are never written over it, not by set and not by reset; the form says so (settingsNote)
test("another version is never overwritten: set and reset hold for the session, saved stays false, the note says why (review F5)", () => {
  for (const raw of ['{"v":9}', '{"v":2,"hand":"left","newField":{"a":[1,2]},"pads":{"x":{"pitch":1}}}', '{"hand":"left"}', '{"v":"1"}']) {
    const st = fakeStorage({ ...OLD, [SETTINGS_KEY]: raw });
    const store = createSettings({ storage: st });
    assert.equal(store.state, "other", raw); assert.equal(store.readOnly, true, raw);
    assert.equal(settingsNote(store), "other", "the form explains it at once");
    let told = null;
    store.onChange((s) => { told = s; });
    const s = store.set({ autoRudder: false, hand: "left" });
    assert.equal(s.autoRudder, false); assert.equal(told.autoRudder, false, "the page still follows the change");
    assert.equal(store.saved, false);
    assert.equal(store.reset().hand, "right");
    assert.deepEqual(st.writes, [], `never written: ${raw}`);
    assert.equal(st.m.get(SETTINGS_KEY), raw, "the stored value left byte for byte");
    for (const [k, v] of Object.entries(OLD)) assert.equal(st.m.get(k), v, `${k} untouched`);
  }
  // the other states write on the player's change and the note follows the write
  const ok = createSettings({ storage: fakeStorage({ [SETTINGS_KEY]: '{"v":1}' }) });
  assert.equal(ok.readOnly, false); assert.equal(settingsNote(ok), null);
  ok.set({ muted: true }); assert.equal(settingsNote(ok), null);
  const refuse = createSettings({ storage: { get: () => null, set: () => false } });
  assert.equal(settingsNote(refuse), null, "nothing to say before a change");
  refuse.set({ muted: true }); assert.equal(settingsNote(refuse), "unsaved");
});

test("a storage that throws or refuses: the defaults, no exception, saved = false (the page says it holds for this session only)", () => {
  const bad = { get() { throw new Error("SecurityError"); }, set() { throw new Error("QuotaExceeded"); } };
  const store = createSettings({ storage: bad });
  assert.equal(store.state, "absent");
  assert.equal(store.get().hand, "right");
  const s = store.set({ hand: "left" });
  assert.equal(s.hand, "left", "kept for the session"); assert.equal(store.saved, false);
  const refuse = { get: () => null, set: () => false };
  const s2 = createSettings({ storage: refuse });
  s2.set({ muted: true });
  assert.equal(s2.saved, false); assert.equal(s2.get().muted, true);
  // without any localStorage (Node): the default store works and saves nothing
  const s3 = createSettings();
  assert.equal(s3.get().quality, "auto");
  s3.set({ quality: "low" });
  assert.equal(s3.saved, false);
});
