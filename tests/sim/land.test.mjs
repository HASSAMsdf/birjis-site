// node --test tests/sim/ : site/v2/flight/land.js, the made-up countryside round the airports (phase 2 of the one cockpit, lane
// R5), and the shape of the aircraft's shadow (acshadow.js). What must hold: the layout is the same every time; the turned and bent
// grid can be walked both ways; the river and the lake stay off the hills and the airports; no tree and no house stands on or
// near the pavement, in an approach strip or in the water; the shader is written from the same constants; and the land gives no
// number to the flight model.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import * as LD from "../../site/v2/flight/land.js";
import { createNav } from "../../sim/nav.js";
import { createGround } from "../../sim/ground.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const WORLD = JSON.parse(fs.readFileSync(ROOT + "data/world.json", "utf8"));
const GROUND = createGround(WORLD, createNav(WORLD));
const hAt = (x, z) => GROUND.height(x, z);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const read = (f) => fs.readFileSync(ROOT + f, "utf8").replace(/\/\/.*$/gm, "");

test("land: a pure module that imports nothing; same place, same land", () => {
  const src = read("site/v2/flight/land.js");
  assert.deepEqual([...src.matchAll(/^\s*import\s/gm)], []);
  for (const bad of ["Math.random", "Date.now", "performance.now", "document.", "window.", "\"three\""]) assert.ok(!src.includes(bad), bad);
  const run = () => JSON.stringify([LD.landAt(1234.5, -987.2), LD.sectionThings(2, -3, { quality: "high", ok: () => true, height: () => 180 }).trees.slice(0, 80)]);
  assert.equal(run(), run());
});

test("land: only a picture (no file of sim/ or data reads it)", () => {
  for (const f of fs.readdirSync(ROOT + "sim").filter((n) => n.endsWith(".js"))) assert.ok(!/flight\/land|LAND_GLSL|landAt/.test(fs.readFileSync(ROOT + "sim/" + f, "utf8")), f);
});

test("the turned and bent grid: toWorld is the inverse of toLand", () => {
  for (const [x, z] of [[0, 0], [5321.5, -7710.2], [-24000, 18000], [60000, -45000]]) {
    const [u, v] = LD.toLand(x, z), [x1, z1] = LD.toWorld(u, v);
    near(x1, x, 0.01, "x"); near(z1, z, 0.01, "z");
  }
});

test("the fields: many sizes and every kind, none repeated in rows; the sections found near a place cover it", () => {
  const kinds = new Map(), size = new Map(), step = 45;
  for (let x = -14000; x < 14000; x += step) for (let z = 12000; z < 26000; z += step) {
    const L = LD.landAt(x, z);
    kinds.set(L.kind, (kinds.get(L.kind) || 0) + 1);
    const id = `${L.i},${L.j},${L.field}`; size.set(id, (size.get(id) || 0) + step * step / 1e4);
  }
  assert.equal(kinds.size, LD.KINDS.length + 1, "every kind and the woods");
  const n = [...kinds.values()].reduce((a, b) => a + b, 0);
  for (const [k, c] of kinds) assert.ok(c / n > 0.025 && c / n < 0.18, `${k}: ${(c / n * 100).toFixed(1)} % of the land`);
  const ha = [...size.values()].filter((v) => v > 1).sort((a, b) => a - b), q = (p) => ha[Math.floor(p * ha.length)];
  assert.ok(q(0.9) / q(0.1) > 3, `field sizes from ${q(0.1).toFixed(0)} to ${q(0.9).toFixed(0)} ha (10 % and 90 %)`);
  assert.ok(q(0.5) > 5 && q(0.5) < 40, `middle ${q(0.5).toFixed(0)} ha`);
  // the same colour rarely lies four in a row along the grid: no tile that repeats
  const S = LD.LAND.sec_m; let run = 0, most = 0, last = null;
  for (let i = 0; i < 400; i++) { const [x, z] = LD.toWorld(i * S[0] / 3, 21000), k = LD.landAt(x, z).kind; run = k === last ? run + 1 : 1; last = k; most = Math.max(most, run); }
  assert.ok(most <= 9, `${most} samples of one kind in a row (three to a section)`);
  for (const [x, z] of [[300, 4000], [-8123, 911], [15000, -9000]]) {
    const L = LD.sectionsNear(x, z, 900).map(String);
    for (let a = 0; a < 6.28; a += 0.4) assert.ok(L.includes(String(LD.sectionOf(x + 900 * Math.cos(a), z + 900 * Math.sin(a)))), "a section within reach");
  }
});

test("the river and the lake lie on the plain: clear of the hills, the airports and the runways' ends", () => {
  const ter = WORLD.terrain, base = ter.base_ft * 0.3048, clear = (x, z, what) => {
    for (const a of WORLD.airports) assert.ok(Math.hypot(x - a.pos[0], z - a.pos[1]) > a.flat_r_m, `${what} at (${x | 0}, ${z | 0}) inside ${a.ident}'s flat circle`);
    near(hAt(x, z), base, 6, `${what} at (${x | 0}, ${z | 0}): the plain's height`);
  };
  for (let x = -30000; x <= 45000; x += 50) clear(x, LD.riverZ(x)[0], "the river");
  let wet = 0;
  for (let x = 5000; x < 9000; x += 40) for (let z = 3500; z < 6000; z += 40) if (LD.lakeDist(x, z) < 0) { wet++; clear(x, z, "the lake"); }
  assert.ok(wet * 0.16 > 60 && wet * 0.16 < 200, `the lake: ${(wet * 0.16).toFixed(0)} ha`);
  // the distance to the bank is a distance: 100 m north of the line's bank reads about 100
  for (const x of [-9000, 1500, 12000]) { const [z, d] = LD.riverZ(x), l = Math.hypot(1, d), hw = -LD.riverDist(x, z); near(LD.riverDist(x + d / l * (hw + 60), z - (hw + 60) / l), 60, 4, "bank distance"); assert.ok(hw >= 10 && hw <= 24, `half width ${hw}`); }
});

test("trees and houses: on the ground, clear of the pavement, the approaches and the water; villages and farms in reach of home; phones get fewer", () => {
  const ok = LD.siteFilter(WORLD, hAt), S = LD.STRIDE;
  const runs = WORLD.airports.flatMap((a) => a.runways.map((r) => ({ a: r.a, b: r.b, hw: r.width_m / 2 })));
  const count = {};
  for (const quality of ["high", "low"]) {
    let trees = 0, houses = 0;
    for (const apt of WORLD.airports) for (const [i, j] of LD.sectionsNear(apt.pos[0], apt.pos[1], 3500)) {
      const T = LD.sectionThings(i, j, { quality, ok, height: hAt });
      trees += T.n; houses += T.m;
      assert.equal(T.trees.length, T.n * S); assert.equal(T.houses.length, T.m * S);
      for (const [A, what] of [[T.trees, "tree"], [T.houses, "house"]]) for (let k = 0; k < A.length; k += S) {
        const x = T.cx + A[k], z = T.cz + A[k + 2];
        near(A[k + 1], hAt(x, z), 0.05, `${what} on the ground`);
        assert.equal(GROUND.at(x, z).surf, "grass", `${what} at (${x | 0}, ${z | 0}) on the pavement`);
        assert.ok(LD.riverDist(x, z) > 0 && LD.lakeDist(x, z) > 0, `${what} in the water`);
        assert.ok(A[k + 4] > 2 && A[k + 4] < 26, `${what} ${A[k + 4]} m high`); assert.ok(A[k + 7] >= 0 && A[k + 7] <= 1.0001, "rank");
        assert.ok(Math.hypot(A[k], A[k + 2]) <= T.r + 1e-3, "inside the section's circle");
        for (const r of runs) {   // nothing beside a runway or under its approach (130 m each side at the threshold)
          const L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), ux = (r.b[0] - r.a[0]) / L, uz = (r.b[1] - r.a[1]) / L, s = (x - r.a[0]) * ux + (z - r.a[1]) * uz, t = Math.abs((x - r.a[0]) * uz - (z - r.a[1]) * ux);
          assert.ok(!(s > -2500 && s < L + 2500 && t < 125), `${what} at ${s | 0} m along, ${t | 0} m beside a runway`);
        }
        if (k) assert.ok(A[k + 7] >= A[k - S + 7] - 1e-6, "sorted by rank");
      }
    }
    count[quality] = { trees, houses };
  }
  assert.ok(count.low.trees < count.high.trees * 0.72, `trees ${count.low.trees} on a phone, ${count.high.trees} on a desktop`);
  let v = 0; const seen = [];
  for (const [i, j] of LD.sectionsNear(0, 0, 6000)) { const g = LD.villageAt(i, j); if (g) { v++; seen.push(`(${g.x | 0}, ${g.z | 0})`); } }
  assert.ok(v >= 2, `villages within 6 km of home: ${seen.join(" ")}`);
});

test("the shader is the same land: the constants of LAND, the hash and its offsets are written into LAND_GLSL", () => {
  const G = LD.LAND_GLSL, g = (v) => { const s = String(+v.toPrecision(9)); return /[.e]/.test(s) ? s : s + ".0"; };
  for (const v of [...LD.LAND.sec_m, LD.LAND.line_jit, LD.LAND.cut_jit, ...LD.LAND.road_p, ...LD.LAND.edge_p, LD.LAND.wood_p, LD.LAND.village_p, ...LD.LAND.village_r, LD.LAND.river.hw, LD.LAND.lake.a, LD.LAND.lake.b]) assert.ok(G.includes(g(v)), `${v} in the shader`);
  for (const [a, k, p] of [...LD.LAND.bend_u, ...LD.LAND.bend_v, ...LD.LAND.river.s]) assert.ok(G.includes(`${g(a)}*sin(${g(k)}*`) && G.includes(`+${g(p)})`), `the wave ${a}, ${k}, ${p}`);
  for (const s of ["374761393u", "668265263u", "(h^(h>>13u))*1274126177u", "h^(h>>16u)", "100000", "200000", "300000", "400000", "90001", "90002"]) assert.ok(G.includes(s), s);
  // the hash, with unsigned 32-bit numbers as the shader has them
  const M = 2n ** 32n, u = (v) => ((BigInt(v) % M) + M) % M, sh = (i, j) => { let h = (u(i) * 374761393n + u(j) * 668265263n) % M; h = ((h ^ (h >> 13n)) * 1274126177n) % M; return Number(h ^ (h >> 16n)); };
  for (const [i, j] of [[0, 0], [-3, 17], [90001, -44], [400007, -91], [-120000, 5]]) assert.equal(LD.h32(i, j), sh(i, j), `hash(${i}, ${j})`);
});
