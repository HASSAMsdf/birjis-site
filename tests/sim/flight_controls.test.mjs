// node --test tests/sim/ : step B6 (decision ق67), the flight controls' commands. The control wheel, the rudder pedals with
// their toe brakes and the parking brake had a position (sw) but nothing read it: out.ctl is now what the flight model
// reads (elevator, aileron, rudder, the two main wheel brakes, the parking brake, the nose-wheel steering angle).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createSystems } from "../../sim/systems.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
const P = makeParams(J("data/c172s-training-values.json"));
const C = J("data/cockpit-controls.json");
const GROUND = { tas_ms: 0, rho: 1.225, oat_c: 15, onGround: true, alt_ft: 0 };
const AIR = { tas_ms: 55, rho: 1.12, oat_c: 10, onGround: false, alt_ft: 3000 };
const make = (start = "running", env = GROUND) => { const s = createSystems(P, { controls: C, variant: "2017-2022", seed: 1, start, env }); s.step(0.1, env); return s; };
const PEDAL = P.v("gear.steer_pedal_deg"), MAX = P.v("gear.steer_brake_max_deg");

test("the wheel: pitch axis = elevator (+ pull), roll axis = aileron (+ right), at once and clamped", () => {
  const s = make();
  assert.deepEqual([s.out.ctl.elevator, s.out.ctl.aileron], [0, 0]);
  s.set("yoke", [0.5, -0.25]);
  assert.deepEqual([s.out.ctl.elevator, s.out.ctl.aileron], [0.5, -0.25], "set() shows at once");
  s.set("yoke", [3, -3]);
  assert.deepEqual([s.out.ctl.elevator, s.out.ctl.aileron], [1, -1]);
});

test("the pedals: rudder, toe brakes 0..1, nose-wheel steering on the ground up to gear.steer_pedal_deg (IM 7-42)", () => {
  const s = make();
  s.set("parking_brake", "OFF");
  s.set("pedals", [1, 0, 0]);
  assert.equal(s.out.ctl.rudder, 1);
  assert.equal(s.out.ctl.steer_deg, PEDAL, "full right pedal: the bungee's arc");
  s.set("pedals", [-0.5, 0, 0]);
  assert.equal(s.out.ctl.steer_deg, -PEDAL / 2);
  // one brake adds turn up to gear.steer_brake_max_deg
  s.set("pedals", [1, 0, 1]);
  assert.equal(s.out.ctl.brake_r, 1);
  assert.equal(s.out.ctl.brake_l, 0);
  assert.equal(s.out.ctl.steer_deg, MAX, "right pedal and right brake: the most the nose wheel turns");
  s.set("pedals", [-1, 1, 0]);
  assert.equal(s.out.ctl.steer_deg, -MAX);
  s.set("pedals", [0, -1, -1]);
  assert.deepEqual([s.out.ctl.brake_l, s.out.ctl.brake_r], [0, 0], "a brake is never negative");
});

test("the parking brake SET holds both main wheel brakes (IM 7-43); OFF gives them back to the toes", () => {
  const s = make();
  s.set("pedals", [0, 0, 0]);
  s.set("parking_brake", "SET");
  assert.deepEqual([s.out.ctl.park, s.out.ctl.brake_l, s.out.ctl.brake_r], [true, 1, 1]);
  s.set("parking_brake", "OFF");
  assert.deepEqual([s.out.ctl.park, s.out.ctl.brake_l, s.out.ctl.brake_r], [false, 0, 0]);
  s.set("pedals", [0, 0.4, 0]);
  assert.equal(s.out.ctl.brake_l, 0.4);
});

test("in the air the pedals move the rudder only: no nose-wheel steering; the wheel works the same", () => {
  const s = make("air", AIR);
  s.set("pedals", [1, 0, 1]);
  s.step(0.1, AIR);
  assert.equal(s.out.ctl.rudder, 1);
  assert.equal(s.out.ctl.steer_deg, 0);
  s.set("yoke", [-0.3, 0.6]);
  assert.deepEqual([s.out.ctl.elevator, s.out.ctl.aileron], [-0.3, 0.6]);
  assert.equal(s.out.ctl.park, false, "the air start releases the parking brake");
});

test("out.ctl survives serialize/restore", () => {
  const s = make();
  s.set("yoke", [0.2, 0.1]); s.set("pedals", [0.3, 0, 0]); s.set("parking_brake", "OFF");
  const t = make();
  t.restore(s.serialize());
  assert.deepEqual(t.out.ctl, s.out.ctl);
});
