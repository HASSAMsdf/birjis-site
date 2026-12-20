// node --test tests/sim/ : sim/ground.js, the height, the normal and the surface under a point of the fictional world
// (docs/flight-contract.md «sim/ground.js», ق86).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createNav } from "../../sim/nav.js";
import { createGround } from "../../sim/ground.js";
import { FT } from "../../sim/atmosphere.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const WORLD = JSON.parse(fs.readFileSync(ROOT + "data/world.json", "utf8"));
const nav = createNav(WORLD);
const G = createGround(WORLD, nav);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const apt = (id) => WORLD.airports.find((a) => a.ident === id);

test("the module is pure and imports only the atmosphere's units", () => {
  const code = fs.readFileSync(ROOT + "sim/ground.js", "utf8");
  for (const bad of ["Math.random", "Date.now", "document.", "window.", "THREE", "require(", "fetch("]) assert.ok(!code.includes(bad), bad);
  const imports = [...code.matchAll(/^import .* from "(.*)";$/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ["./atmosphere.js"]);
  assert.throws(() => createGround(WORLD, null), /nav/);
  assert.throws(() => createGround(null, nav), /world/);
});

test("the height is nav.terrainAt in metres, bit for bit, everywhere", () => {
  const pts = [[0, 0], [1234.5, -987.6], [15000, -20000], [14000, -21500], [-14000, 30000], [-25336.9, 69612.4], [52000, -18000], [-59000, 99000]];
  for (const [x, z] of pts) assert.equal(G.at(x, z).h_m, nav.terrainAt(x, z) * FT, `${x},${z}`);
  for (const a of WORLD.airports) near(G.at(a.pos[0], a.pos[1]).h_m, a.elev_ft * FT, 1e-9, `${a.ident} elevation`);
});

test("the normal: exactly [0, 1, 0] on a flat airport, unit length and along the slope on a hill", () => {
  assert.deepEqual(G.at(0, 0).n_w, [0, 1, 0]);
  assert.deepEqual(G.at(-60, 215).n_w, [0, 1, 0]);
  // on the side of SAQR HILL (a cosine bump): the analytic gradient of h_ft·½(1 + cos(π d/r))
  const hill = WORLD.terrain.hills.find((h) => h.name_en === "SAQR HILL");
  const x = hill.x + 1000, z = hill.z + 500;
  const d = Math.hypot(x - hill.x, z - hill.z);
  const dhdd = -hill.h_ft * FT * 0.5 * Math.sin((Math.PI * d) / hill.r_m) * (Math.PI / hill.r_m);
  const gx = dhdd * ((x - hill.x) / d), gz = dhdd * ((z - hill.z) / d);
  const l = Math.hypot(gx, 1, gz);
  const n = G.at(x, z).n_w;
  near(Math.hypot(...n), 1, 1e-12, "unit");
  near(n[0], -gx / l, 1e-6, "n_x"); near(n[1], 1 / l, 1e-6, "n_y"); near(n[2], -gz / l, 1e-6, "n_z");
  assert.ok(n[0] > 0 && n[2] > 0, "the normal leans downhill, away from the top (east and south of it)");
  // the slope is real: more than a degree there
  assert.ok(Math.acos(n[1]) > 1 * Math.PI / 180, `slope ${Math.acos(n[1]) * 180 / Math.PI}°`);
});

test("surface: runway, taxiway, ramp and grass at the training airport, in that order", () => {
  const s = (x, z) => { const g = G.at(x, z); return [g.surf, g.area && g.area.kind, g.area && g.area.id, g.area && g.area.airport]; };
  const hw = apt("XSDR").runways[0].width_m / 2;
  assert.deepEqual(s(300, 0), ["paved", "runway", "09/27", "XSDR"]);
  assert.deepEqual(s(300, hw - 0.05), ["paved", "runway", "09/27", "XSDR"]);
  assert.deepEqual(s(300, hw + 0.05), ["grass", null, null, null]);
  assert.deepEqual(s(300, -hw - 0.05), ["grass", null, null, null]);
  assert.deepEqual(s(-761.9, 0), ["paved", "runway", "09/27", "XSDR"]);
  assert.deepEqual(s(-775, 0), ["grass", null, null, null]);           // past the threshold and the taxiway beside it
  assert.deepEqual(s(300, 120), ["paved", "taxiway", "A", "XSDR"]);
  assert.deepEqual(s(300, 125.3), ["paved", "taxiway", "A", "XSDR"]);
  assert.deepEqual(s(300, 125.4), ["grass", null, null, null]);
  assert.deepEqual(s(0, 61), ["paved", "taxiway", "A2", "XSDR"]);     // the hold-short point of A2
  assert.deepEqual(s(0, 0), ["paved", "runway", "09/27", "XSDR"]);     // where A2 meets the runway: the runway wins
  assert.deepEqual(s(0, 200), ["paved", "ramp", "MAIN", "XSDR"]);
  assert.deepEqual(s(149, 259), ["paved", "ramp", "MAIN", "XSDR"]);
  assert.deepEqual(s(151, 259), ["grass", null, null, null]);
  assert.deepEqual(s(5000, 5000), ["grass", null, null, null]);
});

test("every parking spot, ramp spot and hold-short point of the world is on paved ground", () => {
  for (const a of WORLD.airports) {
    for (const p of [...a.parking, a.ramp_spot]) assert.equal(G.at(p.pos[0], p.pos[1]).surf, "paved", `${a.ident} ${p.id || "ramp spot"}`);
    for (const h of a.hold_short) {
      const g = G.at(h.pos[0], h.pos[1]);
      assert.equal(g.surf, "paved", `${a.ident} hold ${h.twy}`);
      assert.equal(g.area.kind, "taxiway", `${a.ident} hold ${h.twy}`);
    }
    for (const r of a.runways) {
      const mid = [(r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2];
      assert.deepEqual(G.at(mid[0], mid[1]).area, { airport: a.ident, kind: "runway", id: r.id });
    }
  }
});

test("no state: the same point gives the same answer, as a fresh object", () => {
  const a = G.at(123.4, 56.7), b = G.at(123.4, 56.7);
  assert.deepEqual(a, b);
  assert.notEqual(a, b); assert.notEqual(a.n_w, b.n_w);
  a.n_w[0] = 9; assert.deepEqual(G.at(123.4, 56.7).n_w, b.n_w);
});
