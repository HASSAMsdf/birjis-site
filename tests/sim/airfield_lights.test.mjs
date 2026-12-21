// node --test tests/sim/ : sim/airfield_lights.js (Phase 6, lane B part 1, decision ق164): the night lights of the three
// airports by AC 150/5340-30J chapter 2: the system of each runway (§2.2), the threshold/runway end groups (§2.3.2), the
// runway edge lights with their caution zones (§2.3.1), the taxiway and apron edge lights of Table 2-1 (§2.5), the colour
// each light shows toward an eye, and a pure module. The numbers come from world.standards.lights, never from here.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { airportLights, airfieldLights, lightColour, twySpacing, edgeSpacing } from "../../sim/airfield_lights.js";
import { FT } from "../../sim/atmosphere.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const WORLD = JSON.parse(fs.readFileSync(ROOT + "data/world.json", "utf8"));
const STD = WORLD.standards;
const L = Object.fromEntries(Object.entries(STD.lights).map(([k, e]) => [k, e.v]));
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const apt = (id) => WORLD.airports.find((a) => a.ident === id);
const IN = FT / 12;

// the runway frame of a light: u ft along from end 0's threshold, v ft to the left of the landing direction from end 0
function frame(rwy) {
  const [e0, e1] = rwy.ends, d = [e1.thr[0] - e0.thr[0], e1.thr[1] - e0.thr[1]], len = Math.hypot(...d);
  const f = [d[0] / len, d[1] / len], left = [f[1], -f[0]];
  const uv = (p) => { const q = [p[0] - e0.thr[0], p[2] - e0.thr[1]]; return [(q[0] * f[0] + q[1] * f[1]) / FT, (q[0] * left[0] + q[1] * left[1]) / FT]; };
  // an eye h m up, u ft along, v ft left
  const eye = (u, v = 0, h = 30) => [e0.thr[0] + (f[0] * u + left[0] * v) * FT, 200, e0.thr[1] + (f[1] * u + left[1] * v) * FT].map((x, i) => (i === 1 ? h + (rwy.ends[0].elev_ft || 0) * FT : x));
  return { e0, e1, f, len_ft: len / FT, uv, eye, hw_ft: (rwy.width_m ?? rwy.wid_ft * FT) / 2 / FT };
}
// distance from p (x, z) to the segment a-b
function distSeg(p, a, b) {
  const d = [b[0] - a[0], b[1] - a[1]], L2 = d[0] * d[0] + d[1] * d[1];
  const t = L2 > 0 ? Math.min(1, Math.max(0, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / L2)) : 0;
  return Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t);
}
function inPoly(p, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}
// how far p (x, z) is outside every piece of pavement of the airport (negative: inside one)
function clearance(a, p) {
  let d = Infinity;
  for (const r of a.runways) {
    const F = frame(r), [u, v] = F.uv([p[0], 0, p[1]]);
    const du = Math.max(-u, u - F.len_ft, 0) * FT, dv = Math.max(Math.abs(v) - F.hw_ft, 0) * FT;
    d = Math.min(d, u >= 0 && u <= F.len_ft && Math.abs(v) <= F.hw_ft ? -1 : Math.hypot(du, dv));
  }
  for (const t of a.taxiways) for (let i = 1; i < t.points.length; i++) d = Math.min(d, distSeg(p, t.points[i - 1], t.points[i]) - t.width_m / 2);
  for (const rp of a.ramps) {
    if (inPoly(p, rp.points)) return -1;
    for (let i = 0; i < rp.points.length; i++) d = Math.min(d, distSeg(p, rp.points[i], rp.points[(i + 1) % rp.points.length]));
  }
  return d;
}

test("airfield lights: a pure module (no JSON, no three.js, no DOM, no randomness, no clock); same inputs, same output; inputs untouched", () => {
  const src = fs.readFileSync(ROOT + "sim/airfield_lights.js", "utf8").replace(/\/\/.*$/gm, "");
  const imports = [...src.matchAll(/^\s*import\s[^;]*?from\s+["']([^"']+)["']/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ["./atmosphere.js"]);
  for (const bad of ["Math.random", "Date.now", "performance.now", "document.", "window.", "three", "require("]) assert.ok(!src.includes(bad), bad);
  const frozen = JSON.parse(JSON.stringify(WORLD));
  const deepFreeze = (o) => { if (o && typeof o === "object") { Object.freeze(o); for (const v of Object.values(o)) deepFreeze(v); } return o; };
  deepFreeze(frozen);
  const a = airfieldLights(frozen, frozen.standards), b = airfieldLights(WORLD, STD);
  assert.deepEqual(a, b);
  // the bare lights block and bare values do too
  const bare = Object.fromEntries(Object.entries(STD.lights).map(([k, e]) => [k, e.v]));
  assert.deepEqual(airfieldLights(WORLD, { lights: bare }), b);
  assert.throws(() => airportLights(apt("XSDR"), { markings: STD.markings }), /lights\./);
});

test("airfield lights: Table 2-1 spacing (two edges and single edges) and the runway's fewest intervals", () => {
  const two = L.twy_max_ft, one = L.twy_single_max_ft;
  for (const [len, n, s] of [[40, 2, 40], [50, 2, 50], [80, 3, 40], [100, 3, 50], [150, 3, 75], [200, 3, 100], [300, 3, 150], [1000, 6, 200], [1001, 7, 1001 / 6]]) {
    const r = twySpacing(len, two);
    assert.equal(r.n, n, `two edges ${len} ft`); near(r.s_ft, s, 1e-9, `two edges ${len} ft`);
    assert.ok(r.s_ft <= r.max_ft + 1e-9, `${len} ft within its row's maximum`);
  }
  for (const [len, n, s] of [[40, 2, 40], [100, 3, 50], [150, 4, 50], [200, 5, 50], [300, 4, 100], [475, 6, 95]]) {
    const r = twySpacing(len, one);
    assert.equal(r.n, n, `single edge ${len} ft`); near(r.s_ft, s, 1e-9, `single edge ${len} ft`);
  }
  assert.deepEqual(edgeSpacing(400, 200), { n: 3, s_ft: 200 });
  const e = edgeSpacing(5020, 200);
  assert.equal(e.n, 27); near(e.s_ft, 5020 / 26, 1e-9, "5,020 ft in 26 intervals");
  assert.throws(() => twySpacing(-1, two)); assert.throws(() => edgeSpacing(0, 200));
});

test("airfield lights: each runway's system, threshold groups and edge lines (§2.2, §2.3.1.2, §2.3.2.2)", () => {
  const want = { XSDR: ["HIRL", 4], XNKL: ["MIRL", 4], XJBL: ["LIRL", 3] };
  for (const a of WORLD.airports) {
    const R = airportLights(a, STD), rwy = a.runways[0], F = frame(rwy), rep = R.runways[0];
    assert.deepEqual([rep.sys, rep.thr_n], want[a.ident], a.ident);
    const off = F.hw_ft + L.edge_offset_ft;
    const thr = R.lights.filter((l) => l.kind === "rwy_thr"), edge = R.lights.filter((l) => l.kind === "rwy_edge");
    assert.equal(thr.length, 4 * rep.thr_n, `${a.ident}: two groups at each end`);
    for (const [E, u0] of [[F.e0, -L.thr_before_ft], [F.e1, F.len_ft + L.thr_before_ft]]) {
      const mine = thr.filter((l) => l.ref === E.id).map((l) => F.uv(l.pos_w));
      for (const [u] of mine) near(u, u0, 1e-6, `${a.ident} ${E.id}: ${L.thr_before_ft} ft before the threshold`);
      for (const side of [1, -1]) {
        const vs = mine.map(([, v]) => v * side).filter((v) => v > 0).sort((x, y) => y - x);
        assert.equal(vs.length, rep.thr_n, `${a.ident} ${E.id} group ${side}`);
        near(vs[0], off, 1e-6, `${a.ident} ${E.id}: the outermost light in line with the edge lights`);
        for (let k = 1; k < vs.length; k++) near(vs[k - 1] - vs[k], L.thr_step_ft, 1e-6, `${a.ident} ${E.id}: ${L.thr_step_ft} ft centers`);
      }
    }
    // edge lights: both lines, uniform, at most 200 ft; the same stations on both sides (only the left-out lights differ)
    const st = { 1: [], [-1]: [] };
    for (const l of edge) { const [u, v] = F.uv(l.pos_w); near(Math.abs(v), off, 1e-6, `${a.ident} edge line`); st[Math.sign(v)].push(u); }
    const all = [...new Set([...st[1], ...st[-1]].map((u) => u.toFixed(6)))].map(Number).sort((x, y) => x - y);
    const line = [-L.thr_before_ft, ...all, F.len_ft + L.thr_before_ft];
    const gaps = line.slice(1).map((u, i) => u - line[i]);
    for (const g of gaps) { near(g, rep.s_ft, 1e-6, `${a.ident}: uniform spacing`); assert.ok(g <= L.edge_spacing_max_ft, `${a.ident}: ${g} ft`); }
    assert.equal(rep.omitted + rep.flush + edge.length, 2 * all.length, `${a.ident}: every station on both sides but the left-out ones`);
    assert.ok(rep.gap_max_ft <= L.edge_gap_max_ft, `${a.ident}: same-side gap ${rep.gap_max_ft} ft`);
    // heights: elevated at rwy_h_in, in pavement at the pavement
    for (const l of [...thr, ...edge]) near(l.pos_w[1], a.elev_ft * FT + (l.flush ? 0 : L.rwy_h_in * IN), 1e-9, `${a.ident} height`);
  }
  // XSDR: the one light that would stand on taxiway A2 (at the runway's middle, its side) is left out; a 386 ft gap
  const X = airportLights(apt("XSDR"), STD).runways[0];
  assert.equal(X.omitted, 1); assert.equal(X.flush, 0); assert.deepEqual(X.n_side.slice().sort(), [24, 25]);
  near(X.gap_max_ft, 2 * X.s_ft, 1e-6, "XSDR gap");
  // the entrance taxiways A1 and A3 run onto the threshold line: those groups are in pavement, whole (§2.3.2.1.3)
  assert.deepEqual(X.thr_flush, { "09": true, "27": true });
});

test("airfield lights: green toward the approach, red toward the runway; yellow toward an instrument threshold in its caution zone", () => {
  for (const a of WORLD.airports) {
    const R = airportLights(a, STD), rwy = a.runways[0], F = frame(rwy), rep = R.runways[0];
    const thr = R.lights.filter((l) => l.kind === "rwy_thr");
    // an eye on a 3 NM final to end 0 and one to end 1; an eye on the runway's middle
    const app0 = F.eye(-18228), app1 = F.eye(F.len_ft + 18228), mid = F.eye(F.len_ft / 2, 0, 2);
    for (const l of thr) {
      const [green, red] = L.thr_colors;
      const mine = l.ref === F.e0.id ? app0 : app1, other = l.ref === F.e0.id ? app1 : app0;
      assert.equal(lightColour(l, mine), green, `${a.ident} ${l.ref}: green to its approach`);
      assert.equal(lightColour(l, mid), red, `${a.ident} ${l.ref}: red along the runway`);
      assert.equal(lightColour(l, other), red, `${a.ident} ${l.ref}: red to the far end's approach (the runway's end)`);
    }
    const zone = Math.min(L.caution_ft, F.len_ft / 2);
    const inst = (e) => e.marking !== "visual";
    const caution = L.caution_systems.includes(rep.sys);
    let yellow = 0;
    for (const l of R.lights.filter((x) => x.kind === "rwy_edge")) {
      const [u] = F.uv(l.pos_w);
      // the landing from end 0 (eye at its threshold, on the runway) and from end 1
      const from0 = F.eye(-L.thr_before_ft - 1, 0, 2), from1 = F.eye(F.len_ft + L.thr_before_ft + 1, 0, 2);
      const z0 = caution && inst(F.e0) && F.len_ft - u < zone, z1 = caution && inst(F.e1) && u < zone;
      assert.equal(lightColour(l, from0), z0 ? L.caution_color : L.edge_color, `${a.ident} u ${u.toFixed(0)} seen from ${F.e0.id}`);
      assert.equal(lightColour(l, from1), z1 ? L.caution_color : L.edge_color, `${a.ident} u ${u.toFixed(0)} seen from ${F.e1.id}`);
      if (z0 || z1) yellow++;
    }
    const perSide = (id) => rep.caution[id];
    if (a.ident === "XSDR") {
      // both ends instrument (09 non-precision, 27 precision): 2,000 ft zones at both ends, ten stations each at 193 ft
      assert.equal(perSide("09"), 10); assert.equal(perSide("27"), 10); assert.equal(yellow, 40);
    } else if (a.ident === "XNKL") {
      // 05 non-precision, 23 visual: one zone, the last 2,000 ft of the landing on 05 (near the 23 end), yellow toward 05
      assert.equal(perSide("05"), 10); assert.equal(perSide("23"), 0); assert.equal(yellow, 20);
    } else {
      assert.equal(yellow, 0, "a visual runway's LIRL has no caution zone");
    }
  }
});

test("airfield lights: taxiway and apron edges are blue, off the pavement, clear of the runway, and spaced by Table 2-1", () => {
  for (const a of WORLD.airports) {
    const R = airportLights(a, STD), rwy = a.runways[0], F = frame(rwy);
    const tw = R.lights.filter((l) => l.kind === "twy_edge");
    assert.ok(tw.length >= 20, `${a.ident}: ${tw.length} taxiway lights`);
    for (const l of tw) {
      assert.equal(l.colour, L.twy_color); assert.deepEqual(l.faces, []);
      const p = [l.pos_w[0], l.pos_w[2]];
      near(l.pos_w[1], a.elev_ft * FT + L.twy_h_in * IN, 1e-9, "taxiway light height");
      assert.ok(clearance(a, p) >= L.twy_offset_ft * FT - 1e-3, `${a.ident} ${l.ref} (${p.map((x) => x.toFixed(1))}): ${clearance(a, p).toFixed(3)} m off the pavement`);
      // clear of the runway: past its edge light line plus 3 ft, or 10 ft past its threshold lights (§2.5.3.3.1)
      const [u, v] = F.uv(l.pos_w);
      const across = Math.abs(v) >= F.hw_ft + L.edge_offset_ft + L.twy_rwy_clear_ft - 1e-3;
      const beyond = u <= -L.thr_before_ft - L.twy_end_clear_ft + 1e-3 || u >= F.len_ft + L.thr_before_ft + L.twy_end_clear_ft - 1e-3;
      assert.ok(across || beyond, `${a.ident} ${l.ref}: u ${u.toFixed(1)} v ${v.toFixed(1)} ft`);
    }
    for (let i = 0; i < tw.length; i++) for (let j = i + 1; j < tw.length; j++) {
      const d = Math.hypot(tw[i].pos_w[0] - tw[j].pos_w[0], tw[i].pos_w[2] - tw[j].pos_w[2]);
      assert.ok(d >= L.dedupe_ft * FT, `${a.ident}: two taxiway lights ${d.toFixed(2)} m apart`);
    }
    // every apron edge light within single-edge spacing of a neighbour along the edge
    for (const l of tw.filter((x) => x.ref === "MAIN")) {
      const nn = Math.min(...tw.filter((x) => x !== l).map((x) => Math.hypot(x.pos_w[0] - l.pos_w[0], x.pos_w[2] - l.pos_w[2])));
      assert.ok(nn / FT <= 100 + 1e-6, `${a.ident} apron light: nearest ${(nn / FT).toFixed(1)} ft`);
    }
  }
  // XSDR taxiway A (two edges, 2,461 ft between the A1 and A2 lines and A2 and A3): opposite lights in line, at most 200 ft
  const X = airportLights(apt("XSDR"), STD).lights.filter((l) => l.kind === "twy_edge" && l.ref === "A");
  const xs = (z) => X.filter((l) => Math.abs(l.pos_w[2] - z) < 0.01).map((l) => l.pos_w[0]).sort((p, q) => p - q);
  const off = 10.7 / 2 + L.twy_offset_ft * FT;
  const north = xs(120 - off), south = xs(120 + off);
  assert.equal(north.length + south.length, X.length, "every light of A on its two lines");
  for (const x of north) assert.ok(south.some((s) => Math.abs(s - x) < 1e-6), `A: a south light across from ${x.toFixed(2)}`);
  assert.deepEqual(south.filter((s) => !north.some((x) => Math.abs(s - x) < 1e-6)).map((s) => Math.round(s)), [-762, 762], "the outer corners' own lights");
  for (const line of [north, south]) for (let i = 1; i < line.length; i++) assert.ok((line[i] - line[i - 1]) / FT <= 200 + 1e-6, `A: ${((line[i] - line[i - 1]) / FT).toFixed(1)} ft`);
  // A2 between the runway and taxiway A: 331.6 ft → 3 lights a side; between A and the apron: 109.7 ft → 3 a side, one shared at each corner
  const A2 = airportLights(apt("XSDR"), STD).lights.filter((l) => l.kind === "twy_edge" && l.ref === "A2");
  assert.equal(A2.length, 8);
});

test("airfield lights: lightColour reads the first face the eye is in front of", () => {
  const l = { pos_w: [0, 0, 0], colour: "white", faces: [{ n: [1, 0], colour: "yellow" }, { n: [0, 1], colour: "green" }] };
  assert.equal(lightColour(l, [5, 3, 5]), "yellow");
  assert.equal(lightColour(l, [-5, 3, 5]), "green");
  assert.equal(lightColour(l, [-5, 3, -5]), "white");
  assert.equal(lightColour({ ...l, faces: [] }, [5, 0, 5]), "white");
});
