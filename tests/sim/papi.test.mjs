// node --test tests/sim/ : sim/papi.js (Phase 5, W2, decisions ق110, ق111): where the PAPI units stand (AC 150/5340-30J
// §7.5.4) and what each shows (AC 150/5345-28H §3.2.1, Figure 3-1): the five readings of a four-unit PAPI on and off the
// ILS 27 glide slope (harmonised: the same 3° path from the same touchdown point), the transition band, the
// isocandela contours, the mirror image on runway 09, the two-unit PAPI, and a pure module.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { papiSite, papiSites, papiLights, papiReading } from "../../sim/papi.js";
import { createNav } from "../../sim/nav.js";
import { createGround } from "../../sim/ground.js";
import { FT, NM } from "../../sim/atmosphere.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const WORLD = JSON.parse(fs.readFileSync(ROOT + "data/world.json", "utf8"));
const STD = WORLD.standards;
const P = Object.fromEntries(Object.entries(STD.papi).map(([k, e]) => [k, e.v]));
const NAV = createNav(WORLD);
const G = createGround(WORLD, NAV);
const D2R = Math.PI / 180;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const S27 = papiSite(WORLD, "XSDR", "27", STD), S09 = papiSite(WORLD, "XSDR", "09", STD);
const XSDR = WORLD.airports[0], RW = XSDR.runways[0];
const ILS = WORLD.navaids.find((n) => n.ident === "IXSD");

// an eye seen from unit u of a site: dist m out along the approach, azimuth h deg (> 0 to the right looking out),
// elevation angle e deg above the unit's beam centre
function eyeFrom(site, u, dist, e, h = 0) {
  const o = site.out, r = [-o[1], o[0]], p = site.units[u - 1].pos_w;
  const c = Math.cos(h * D2R), s = Math.sin(h * D2R);
  return [p[0] + dist * (o[0] * c + r[0] * s), p[1] + dist * Math.tan(e * D2R), p[2] + dist * (o[1] * c + r[1] * s)];
}

test("papi: a pure module (no JSON, no three.js, no DOM, no randomness, no clock); same inputs, same output; inputs untouched", () => {
  const src = fs.readFileSync(ROOT + "sim/papi.js", "utf8").replace(/\/\/.*$/gm, "");
  const imports = [...src.matchAll(/^\s*import\s[^;]*?from\s+["']([^"']+)["']/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ["./atmosphere.js"]);
  for (const bad of ["Math.random", "Date.now", "performance.now", "document.", "window.", "three", "require("]) assert.ok(!src.includes(bad), bad);
  const frozen = JSON.parse(JSON.stringify(WORLD));
  const deepFreeze = (o) => { if (o && typeof o === "object") { Object.freeze(o); for (const v of Object.values(o)) deepFreeze(v); } return o; };
  deepFreeze(frozen);
  const a = JSON.stringify(papiSites(frozen, frozen.standards)), b = JSON.stringify(papiSites(frozen, frozen.standards));
  assert.equal(a, b);
  const site = deepFreeze(papiSite(frozen, "XSDR", "27", frozen.standards));
  const eye = Object.freeze(eyeFrom(site, 1, 3000, 3));
  assert.equal(JSON.stringify(papiLights(eye, site, frozen.standards)), JSON.stringify(papiLights(eye, site, frozen.standards.papi)));
  assert.equal(JSON.stringify(frozen), JSON.stringify(WORLD), "inputs unchanged");
  assert.throws(() => papiSite(WORLD, "XSDR", "18", STD), /no runway end/);
  assert.throws(() => papiLights(eye, site, STD, { mode: "dusk" }), /mode/);
  assert.equal(papiSites(WORLD, STD).length, 6, "every runway end of the three airports has a PAPI");
});

test("siting XSDR 27 (ILS): four units on the left, 50 ft from the edge, 30 ft apart, on a line across the runway at the glide slope's touchdown point", () => {
  assert.equal(S27.type, "L-880");
  assert.equal(S27.rrp, "ils");
  const thr = RW.ends[1].thr, f = [-1, 0];   // landing on 27: west
  const gpiD = ((ILS.gs.gpi[0] - thr[0]) * f[0] + (ILS.gs.gpi[1] - thr[1]) * f[1]) / FT;
  near(S27.d_ft, gpiD, 1e-9, "RRP = the glide slope's touchdown point (§7.5.4.2.2, within ±30 ft)");
  near(S27.d_ft, ILS.gs.tch_ft / Math.tan(ILS.gs.angle_deg * D2R), 0.05, "954 ft: TCH 50 ft over 3°");
  assert.ok(Math.abs(S27.d_ft - gpiD) <= P.rrp_tol_ft);
  near(S27.path_deg, 3, 0, "the glide slope's angle");
  assert.equal(S27.units.length, 4);
  S27.units.forEach((u, i) => {
    assert.equal(u.id, i + 1);
    near((thr[0] - u.pos_w[0]) / FT, S27.d_ft, 1e-6, `unit ${u.id} on the line across the runway`);
    assert.ok(u.pos_w[2] > 0, `unit ${u.id} on the pilot's left (south when landing west)`);
    near(u.pos_w[2] / FT - RW.width_m / 2 / FT, 50 + 30 * i, 1e-6, `unit ${u.id}: 50 ft from the edge, then 30 ft apart`);
    near(u.pos_w[1], 600 * FT, 1e-9, "beam centres at the runway elevation");
  });
  assert.deepEqual(S27.units.map((u) => Math.round(u.aim_deg * 60 * 1e6) / 1e6), [210, 190, 170, 150], "3°30', 3°10', 2°50', 2°30' (Table 7-2)");
  // the TCH of the lowest on-course signal (third unit, 2°50') on this harmonised PAPI: 47.2 ft (Table 7-1 HG1 asks 40 +5 −20)
  near(S27.lowest_tch_ft, S27.d_ft * Math.tan((170 / 60) * D2R), 1e-9, "lowest on-course TCH");
  near(S27.lowest_tch_ft, 47.22, 0.01, "reported, ق110");
});

test("siting every end: on the pilot's left, at least 50 ft from the runway edge and every taxiway, on the grass inside the airport's flat circle, clear of the other end's beams; D1 = 40 ft · cot(lowest on-course) where no glide path", () => {
  const sites = papiSites(WORLD, STD);
  for (const s of sites) {
    const apt = WORLD.airports.find((a) => a.ident === s.apt);
    const rw = apt.runways.find((r) => r.ends.some((e) => e.id === s.end));
    const end = rw.ends.find((e) => e.id === s.end), other = rw.ends.find((e) => e.id !== s.end);
    const L = Math.hypot(other.thr[0] - end.thr[0], other.thr[1] - end.thr[1]);
    const f = [(other.thr[0] - end.thr[0]) / L, (other.thr[1] - end.thr[1]) / L];   // the landing direction
    near(s.out[0], -f[0], 1e-12, `${s.apt} ${s.end}: out`); near(s.out[1], -f[1], 1e-12, `${s.apt} ${s.end}: out`);
    s.units.forEach((u, i) => {
      const dx = u.pos_w[0] - end.thr[0], dz = u.pos_w[2] - end.thr[1];
      // the pilot's left: the landing direction crossed with the unit's offset is negative (x east, z south, seen from above)
      const lat = f[0] * dz - f[1] * dx;
      assert.ok(lat < 0, `${s.apt} ${s.end} unit ${u.id}: on the pilot's left`);
      const edge_ft = (Math.abs(lat) - rw.width_m / 2) / FT;
      assert.ok(edge_ft >= 50 - 1e-6, `${s.apt} ${s.end} unit ${u.id}: ${edge_ft.toFixed(2)} ft from the runway edge (§7.5.4.7.1: not less than 50 ft)`);
      near(edge_ft, P.edge_dist_ft + P.spacing_ft * i, 1e-6, `${s.apt} ${s.end} unit ${u.id}: inboard unit at edge_dist_ft, then spacing_ft apart`);
      near((dx * f[0] + dz * f[1]) / FT, s.d_ft, 1e-6, `${s.apt} ${s.end} unit ${u.id}: on the line across the runway at d_ft`);
    });
  }
  // no unit stands in another PAPI's beam: from every unit of every other site of the airport it is behind (the units
  // shine only out along their approach) or wider than the beam edge (§3.2.1 item 4), so it neither blocks that light
  // nor sits where a pilot looks for it
  for (const s of sites) for (const t of sites) {
    if (s === t || s.apt !== t.apt) continue;
    for (const u of s.units) for (const v of t.units) {
      const dx = u.pos_w[0] - v.pos_w[0], dz = u.pos_w[2] - v.pos_w[2];
      const along = dx * t.out[0] + dz * t.out[1], across = Math.abs(-dx * t.out[1] + dz * t.out[0]);
      assert.ok(along <= 0 || Math.atan2(across, along) / D2R > P.beam_edge_deg, `${s.apt} ${s.end} unit ${u.id} in the beam of ${t.end} unit ${v.id}`);
    }
  }
  for (const s of sites) {
    const apt = WORLD.airports.find((a) => a.ident === s.apt);
    for (const u of s.units) {
      const [x, , z] = u.pos_w;
      assert.equal(G.at(x, z).surf, "grass", `${s.apt} ${s.end} unit ${u.id}`);
      assert.ok(Math.hypot(x - apt.pos[0], z - apt.pos[1]) < apt.flat_r_m, `${s.apt} ${s.end}: flat ground`);
      for (const t of apt.taxiways) for (let i = 1; i < t.points.length; i++) {
        const p = t.points[i - 1], q = t.points[i], dx = q[0] - p[0], dz = q[1] - p[1], l2 = dx * dx + dz * dz;
        const k = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[1]) * dz) / l2));
        const d = Math.hypot(x - p[0] - k * dx, z - p[1] - k * dz) - t.width_m / 2;
        assert.ok(d >= 50 * FT, `${s.apt} ${s.end} unit ${u.id}: ${(d / FT).toFixed(0)} ft from taxiway ${t.id}`);
      }
      // the beam centres of a bar on one horizontal plane (§7.5.4.7.4 item 1: within ±1 in)
      assert.ok(s.units.every((v) => Math.abs(v.pos_w[1] - u.pos_w[1]) < 1e-9), "one horizontal plane");
    }
    if (s.rrp === "tch") {
      const low = P.path_deg + P.aim_min[s.type][P.lowest_on_course[s.type]] / 60;
      near(s.d_ft, P.tch_ft / Math.tan(low * D2R), 1e-9, `${s.apt} ${s.end}: D1 (§7.5.4.3.1)`);
      near(s.lowest_tch_ft, P.tch_ft, 1e-9, `${s.apt} ${s.end}: TCH 40 ft`);
    }
  }
  const by = Object.fromEntries(sites.map((s) => [s.apt + " " + s.end, s]));
  assert.deepEqual(sites.map((s) => `${s.apt} ${s.end} ${s.type} ${s.rrp}`), ["XSDR 09 L-880 gp", "XSDR 27 L-880 ils", "XNKL 05 L-881 gp", "XNKL 23 L-881 tch", "XJBL 15 L-881 tch", "XJBL 33 L-881 tch"]);
  near(by["XJBL 15"].d_ft, 832.75, 0.01, "40 ft / tan 2°45'");
  assert.deepEqual(by["XNKL 05"].units.map((u) => Math.round(u.aim_deg * 60 * 1e6) / 1e6), [195, 165], "3°15', 2°45' (Table 7-3)");
});

// (review L4) the renderer needs the ground under each unit as well as the beam centre: in this flat world the beam plane
// (runway elevation, §7.5.4.7.4) is the grass itself, so a housing centred on pos_w would be half buried
test("site geometry for the renderer: base_w is the ground under each unit (sim/ground.js), pos_w the beam centre straight above it or on it", () => {
  for (const s of papiSites(WORLD, STD)) {
    for (const u of s.units) {
      assert.ok(Array.isArray(u.base_w) && u.base_w.length === 3 && u.base_w.every(Number.isFinite), `${s.apt} ${s.end} unit ${u.id}: base_w`);
      assert.equal(u.base_w[0], u.pos_w[0]); assert.equal(u.base_w[2], u.pos_w[2]);
      assert.equal(u.base_w[1], G.height(u.base_w[0], u.base_w[2]), `${s.apt} ${s.end} unit ${u.id}: on the ground`);
      near(u.pos_w[1] - u.base_w[1], P.beam_h_ft * FT, 1e-9, `${s.apt} ${s.end} unit ${u.id}: the beam plane beam_h_ft above the ground`);
    }
  }
  // the eye is a world-frame position (x east, y MSL, z south): the same eye moved by a floating-origin offset reads
  // differently, so a renderer passes the camera's world position, not its rebased scene position
  const eye = eyeFrom(S27, 2, 1852, 3);
  assert.equal(papiReading(papiLights(eye, S27, STD)), "2W2R");
  assert.notEqual(papiReading(papiLights([eye[0] - 762, eye[1] - 600 * FT, eye[2]], S27, STD)), "2W2R", "a rebased eye is wrong");
});

test("harmonised with ILS 27: on the glide slope 2 white 2 red at 1, 2 and 3 NM; slightly high 3W1R, high 4W, slightly low 1W3R, low 4R", () => {
  // eyes on the extended centerline at heights from the glide slope's touchdown point; nav.loc reads the same eye
  const gpi = ILS.gs.gpi;
  for (const nm of [1, 2, 3]) {
    const x = RW.ends[1].thr[0] + nm * NM;
    const want = [[0, "2W2R"], [0.25, "3W1R"], [0.6, "4W0R"], [-0.25, "1W3R"], [-0.6, "0W4R"]];
    for (const [d, reading] of want) {
      const ang = 3 + d;
      const alt_ft = ILS.gs.elev_ft + ((x - gpi[0]) / FT) * Math.tan(ang * D2R);
      const rx = NAV.loc("IXSD", [x, 0], alt_ft);
      assert.ok(rx.gsValid, `${nm} NM ${d}: glide slope received`);
      near(rx.gs_dev_deg, -d, 1e-9, `${nm} NM: the glide slope reads ${-d}° (fly down > 0 means above)`);
      const L = papiLights([x, alt_ft * FT, 0], S27, STD);
      assert.equal(papiReading(L), reading, `${nm} NM, ${d >= 0 ? "+" : ""}${d}° from the glide slope`);
      if (d === 0) assert.deepEqual(L.map((l) => l.colour), ["red", "red", "white", "white"], "the two nearest the runway red (Figure A-82)");
    }
  }
  // the PAPI's on-course path (between units 2 and 3) crosses the threshold at the ILS's TCH
  near(S27.d_ft * Math.tan(S27.path_deg * D2R), ILS.gs.tch_ft, 0.01, "same TCH");
});

test("transition band: 3' wide at the beam centre, 5' at 10° azimuth; pink inside it with the white share rising across it", () => {
  const u3 = S27.units[2];
  const at = (dmin, h) => papiLights(eyeFrom(S27, 3, 1500, u3.aim_deg + dmin / 60, h), S27, STD)[2];
  const c = at(0, 0);
  assert.equal(c.colour, "pink");
  near(c.white, 0.5, 1e-6, "half white on the aim");
  for (const [dmin, col] of [[1, "pink"], [-1, "pink"], [1.6, "white"], [-1.6, "red"], [2, "white"], [-2, "red"]]) assert.equal(at(dmin, 0).colour, col, `${dmin}' at the centre`);
  near(at(1, 0).white, (1 + 1.5) / 3, 1e-4, "linear across the band");
  for (const [dmin, col] of [[2, "pink"], [-2, "pink"], [2.6, "white"], [-2.6, "red"]]) assert.equal(at(dmin, 9.999).colour, col, `${dmin}' at 10°`);
  for (const [dmin, col] of [[2, "pink"], [2.1, "white"]]) assert.equal(at(dmin, -6).colour, col, `${dmin}' at −6° (4.2' wide)`);
  // the pink cd lies between the red and the white of the same direction
  const w = at(3, 0).cd, r = at(-3, 0).cd;
  assert.ok(c.cd > r && c.cd < w, "pink between red and white");
});

test("isocandela contours of Figure 3-1: 30,000 cd white and 15,000 red at the centre, the outer values at their contour, dark beyond 10° and behind the unit", () => {
  const u = (e, h, dist = 2000) => papiLights(eyeFrom(S27, 1, dist, S27.units[0].aim_deg + e, h), S27, STD)[0];
  near(u(0.5, 0).cd, 30000, 1e-6, "white centre");
  near(u(-0.5, 0).cd, 15000, 1e-6, "red centre");
  near(u(1.0, 1.0).cd, 30000, 1e-6, "inside the inner circle");
  // just inside each contour's end (0.05° in azimuth, 0.09° off the transition: clear of the band): within 2.5 % of its value
  for (let k = 0; k < 5; k++) {
    const h = P.iso_h_deg[k] - 0.05;
    assert.equal(u(0.09, h).colour, "white");
    assert.equal(u(-0.09, h).colour, "red");
    near(u(0.09, h).cd, P.iso_white_cd[k], P.iso_white_cd[k] * 0.025, `white at ${h}°`);
    near(u(-0.09, h).cd, P.iso_red_cd[k], P.iso_red_cd[k] * 0.025, `red at ${h}°`);
    assert.ok(u(0.09, h).cd >= P.iso_white_cd[k], "at least the contour's value inside it");
  }
  assert.equal(u(0.2, 10.5).colour, "dark");
  assert.equal(u(0.2, -10.5).cd, 0);
  assert.equal(u(4.5, 0).colour, "dark", "above the outer contour");
  assert.equal(u(-4.5, 0).colour, "dark", "below it");
  // behind the unit: an eye on the runway side of the line of units
  const p = S27.units[0].pos_w;
  assert.equal(papiLights([p[0] - 300, p[1] + 20, p[2]], S27, STD)[0].colour, "dark");
  // monotone: weaker away from the centre, in azimuth and in elevation
  let prev = Infinity;
  for (let h = 0; h <= 10; h += 0.25) { const cd = u(0.3, h).cd; assert.ok(cd <= prev + 1e-9, `${h}°`); prev = cd; }
  prev = Infinity;
  for (let e = 0.1; e <= 4; e += 0.1) { const cd = u(e, 0).cd; assert.ok(cd <= prev + 1e-9, `${e}°`); prev = cd; }
  // the night settings: 20 and 5 % of the day (§3.3.8)
  const eye = eyeFrom(S27, 1, 2000, 3);
  const day = papiLights(eye, S27, STD), hi = papiLights(eye, S27, STD, { mode: "night_high" }), lo = papiLights(eye, S27, STD, { mode: "night_low" });
  day.forEach((l, i) => { near(hi[i].cd, l.cd * 0.2, 1e-6, "20 %"); near(lo[i].cd, l.cd * 0.05, 1e-6, "5 %"); assert.equal(hi[i].colour, l.colour); });
  for (const l of day) near(l.intensity, l.cd / 30000, 1e-12, "intensity = cd / 30,000");
});

test("symmetric on 09: the mirror image of every eye sees the same lights on runway 09 as on 27", () => {
  // XSDR is symmetric about its centre: (x, z) → (−x, −z) maps 27's approach onto 09's
  assert.equal(S09.rrp, "gp", "09 harmonised with the RNAV glide path (3°, TCH 50 ft)");
  // the glide slope's touchdown point is written to 0.1 m in the file; the RNAV path's is TCH / tan 3°: 3.5 mm apart
  near(S09.d_ft, S27.d_ft, 0.02, "same distance");
  S09.units.forEach((u, i) => {
    near(u.pos_w[0], -S27.units[i].pos_w[0], 0.005, "mirror x");
    near(u.pos_w[2], -S27.units[i].pos_w[2], 1e-9, "mirror z (north of the runway: the pilot's left landing east)");
    near(u.aim_deg, S27.units[i].aim_deg, 1e-12, "aim");
  });
  let n = 0;
  const a2 = S27.units[1].pos_w, b2 = S09.units[1].pos_w;
  for (const dist of [600, 1852, 5000]) for (const e of [2.2, 2.7, 2.95, 3, 3.05, 3.3, 3.8]) for (const h of [-12, -6, -0.5, 0, 0.5, 6, 12]) {
    const eye = eyeFrom(S27, 2, dist, e, h);
    // the mirror image about the PAPI (unit 2 onto unit 2)
    const mir = [b2[0] - (eye[0] - a2[0]), b2[1] + (eye[1] - a2[1]), b2[2] - (eye[2] - a2[2])];
    const a = papiLights(eye, S27, STD), b = papiLights(mir, S09, STD);
    a.forEach((l, i) => { assert.equal(b[i].colour, l.colour); near(b[i].cd, l.cd, 1e-6, "cd"); near(b[i].white, l.white, 1e-9, "white"); });
    n++;
  }
  assert.equal(n, 147);
});

test("two-unit PAPI (L-881, XJBL 15): on path 1 white 1 red, high 2 white, low 2 red", () => {
  const s = papiSite(WORLD, "XJBL", "15", STD);
  assert.equal(s.units.length, 2);
  for (const [e, want] of [[3, "1W1R"], [3.5, "2W0R"], [2.5, "0W2R"]]) {
    for (const dist of [1000, 3000]) assert.equal(papiReading(papiLights(eyeFrom(s, 1, dist, e), s, STD)), want, `${e}° at ${dist} m`);
  }
});
