// node --test tests/sim/ : the GI 275 standby's knob (2023+). Review of steps B1+B2: its push did nothing. The push opens a
// small menu (sim/systems.js GI275_MENU, assumed: confirm_why in the controls file), the knob scrolls it, a push picks;
// BARO UNITS switches the baro setting between inches and hectopascals. With and without the avionics.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createSystems, GI275_MENU } from "../../sim/systems.js";
import { stateOf, stateText } from "../../site/v2/flight/ui.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const P = makeParams(J("data/c172s-training-values.json"));
const C = J("data/cockpit-controls.json");
const AV = J("data/avionics.json");
const W = J("data/world.json");
const ROW = C.controls.find((c) => c.id === "gi275_knob");
const ENV = { tas_ms: 0, rho: 1.204, oat_c: 14, onGround: true, alt_ft: 0 };
const run = (s, sec) => { for (let i = 0; i < Math.round(sec * 60); i++) s.step(1 / 60, ENV); };
const press = (s) => { s.press("gi275_knob"); s.release("gi275_knob"); };

for (const [name, extra] of [["without the avionics", {}], ["with the avionics", { avionics: AV, world: W }]]) {
  test(`GI 275 knob ${name}: push opens the menu, turn scrolls it, push picks; BARO UNITS to hPa and back`, () => {
    assert.equal(ROW.positions.push, "menu");
    const s = createSystems(P, { controls: C, variant: "2023+", seed: 1, start: "cold", ...extra });
    s.set("master_bat", "ON"); run(s, 0.3);
    assert.equal(s.out.pwr.gi275, true);
    const g = () => s.out.nav.gi275;
    assert.equal(g().unit, "IN");
    assert.equal(g().menu, null);
    const b0 = s.out.nav.gi275_baro_inhg;
    // push: the menu, first item highlighted
    press(s); run(s, 0.05);
    assert.deepEqual(g().menu, { items: GI275_MENU.slice(), item: 0 });
    assert.equal(GI275_MENU[0], "BARO UNITS");
    assert.ok(s.drainEvents().some((e) => e.kind === "gi275_menu" && e.open === true));
    // turning moves the highlight (wrapping), not the baro
    s.turn("gi275_knob", 1); run(s, 0.05);
    assert.equal(g().menu.item, 1);
    assert.equal(s.out.nav.gi275_baro_inhg, b0, "the knob scrolls the menu, the baro stays");
    s.turn("gi275_knob", 1); run(s, 0.05);
    assert.equal(g().menu.item, 0, "wraps");
    assert.match(stateText(stateOf(ROW, s)), /القائمة مفتوحة/);
    // push on BARO UNITS: hPa, menu closed
    press(s); run(s, 0.05);
    assert.equal(g().unit, "HPA");
    assert.equal(g().menu, null);
    const h0 = g().hpa;
    assert.equal(h0, Math.round(b0 * 33.8639));
    assert.match(stateText(stateOf(ROW, s)), new RegExp(`${h0} hPa`));
    // turning now steps hectopascals
    s.turn("gi275_knob", 2); run(s, 0.05);
    assert.equal(g().hpa, h0 + 2 * P.v("av.baro_step_hpa"));
    assert.ok(s.out.nav.gi275_baro_inhg > b0);
    // BACK closes without a change; then back to inches
    press(s); s.turn("gi275_knob", 1); press(s); run(s, 0.05);
    assert.equal(g().unit, "HPA"); assert.equal(g().menu, null);
    press(s); press(s); run(s, 0.05);
    assert.equal(g().unit, "IN");
    // power lost: the menu closes and the push does nothing
    press(s); run(s, 0.05);
    assert.ok(g().menu);
    s.set("master_bat", "OFF"); run(s, 0.3);
    assert.equal(s.out.pwr.gi275, false);
    assert.equal(g().menu, null);
    press(s); run(s, 0.05);
    assert.equal(g().menu, null, "no power: nothing opens");
    // saved and restored
    s.set("master_bat", "ON"); run(s, 0.3); press(s); press(s); run(s, 0.05);
    const t = createSystems(P, { controls: C, variant: "2023+", seed: 1, start: "cold", ...extra });
    t.restore(JSON.parse(JSON.stringify(s.serialize())));
    assert.equal(t.out.nav.gi275.unit, "HPA");
    // a state from before the menu restores with inches and the menu closed
    const old = JSON.parse(JSON.stringify(s.serialize())); delete old.gi275Menu; delete old.gi275Unit;
    t.restore(old);
    assert.equal(t.out.nav.gi275.unit, "IN"); assert.equal(t.out.nav.gi275.menu, null);
  });
}
