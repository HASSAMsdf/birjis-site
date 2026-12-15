// node --test tests/sim/ : data/world.json (the fictional world) and sim/nav.js (bearings, VOR, LOC/GS,
// markers, DME, GPS flight plan and sequencing, direct-to, approaches, missed approach, nearest, VNAV,
// serialize/restore, determinism).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeParams } from "../../sim/params.js";
import { createNav, NAV_DEFAULTS } from "../../sim/nav.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const P = makeParams(JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8")));
const WORLD = JSON.parse(fs.readFileSync(ROOT + "data/world.json", "utf8"));
const NM = 1852;
const FT = 0.3048;
const D2R = Math.PI / 180;
const make = (cfg) => createNav(WORLD, cfg);
const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg || ""} ${a} vs ${b} (+-${eps})`);
const angDiff = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180);
const unit = (h) => [Math.sin(h * D2R), -Math.cos(h * D2R)];
const at = (p, h, nm) => [p[0] + unit(h)[0] * nm * NM, p[1] + unit(h)[1] * nm * NM];
const apt = (id) => WORLD.airports.find((a) => a.ident === id);
const aid = (id) => WORLD.navaids.find((n) => n.ident === id);
const fix = (id) => WORLD.intersections.find((n) => n.ident === id);

// A simple kinematic aircraft that follows the GPS: track = DTK + an intercept angle from XTK,
// turning at most 3 deg/s; altitude given by a function. Returns every gps() output.
function fly(nav, start, opt = {}) {
  let p = [...start.pos];
  let trk = start.trk;
  const gs = opt.gs || 100;
  const dt = opt.dt || 1;
  const outs = [];
  for (let i = 0; i < (opt.steps || 3600); i++) {
    const alt = typeof opt.alt === "function" ? opt.alt(p, outs[outs.length - 1]) : opt.alt ?? 3000;
    const o = nav.gps(p, gs, trk, alt, dt);
    o.p = [...p];
    o.alt = alt;
    outs.push(o);
    if (opt.until && opt.until(o, outs)) break;
    let cmd = trk;
    if (o.dtk != null) cmd = o.dtk - Math.max(-45, Math.min(45, o.xtk_nm * 60));
    const d = ((((cmd - trk) % 360) + 540) % 360) - 180;
    trk = (trk + Math.max(-3 * dt, Math.min(3 * dt, d)) + 360) % 360;
    p = at(p, trk, (gs * dt) / 3600);
  }
  return outs;
}
const evs = (outs) => outs.flatMap((o) => o.events);

// ------------------------------------------------------------------------------------------------ world.json
test("world.json: fictional notice, frame, three X airports, home runway as specified", () => {
  assert.equal(WORLD.notice, "بيانات لعبة خيالية، ليست بيانات ملاحة");
  assert.equal(WORLD.magvar_deg, 0);
  assert.match(WORLD.origin_note, /N00°00\.00' E000°00\.00'/);
  assert.match(WORLD.origin_note, /1852/);
  assert.equal(WORLD.airports.length, 3);
  for (const a of WORLD.airports) {
    assert.match(a.ident, /^X[A-Z]{3}$/, a.ident);
    assert.ok(a.name_ar && a.name_en, a.ident);
    assert.ok(a.runways.length >= 1 && a.freqs.length >= 2, a.ident);
    assert.deepEqual(a.procedures.departures, []);
    assert.deepEqual(a.procedures.arrivals, []);
    for (const r of a.runways) {
      // threshold distance = runway length, headings opposite, true heading matches the runway numbers (magvar 0)
      near(Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), r.len_ft * FT, 0.3, `${a.ident} ${r.id} length`);
      assert.equal(angDiff(r.ends[0].hdg, r.ends[1].hdg), 180);
      for (const e of r.ends) assert.equal(Math.round(e.hdg / 10) % 36 || 36, Number(e.id.slice(0, 2)), `${a.ident} ${e.id}`);
      assert.deepEqual(r.thr, r.ends[0].thr);
    }
  }
  const home = apt("XSDR");
  assert.equal(home.name_ar, "مطار السدرة التدريبي");
  assert.equal(home.elev_ft, 600);
  assert.deepEqual(home.pos, [0, 0]);
  const rw = home.runways[0];
  assert.deepEqual([rw.id, rw.len_ft, rw.wid_ft], ["09/27", 5000, 75]);
  assert.ok(home.taxiways.length && home.hold_short.length && home.ramp_spot && home.ramps.length);
  const nav = make();
  near(nav.brgDist([0, 0], apt("XNKL").pos).dist_nm, 25, 3, "second airport about 25 nm");
  near(nav.brgDist([0, 0], apt("XJBL").pos).dist_nm, 40, 4, "third airport about 40 nm");
});

test("world.json: frequencies in the radio bands and steps of the trainer, LOC on ILS channels, no NDB", () => {
  const [comLo, comHi] = P.v("sys.com_range_mhz");
  const [navLo, navHi] = P.v("sys.nav_range_mhz");
  const comStep = P.v("sys.com_step_khz");
  const navStep = P.v("sys.nav_step_khz");
  const seen = new Set();
  for (const a of WORLD.airports) {
    for (const f of a.freqs) {
      assert.ok(f.mhz >= comLo && f.mhz <= comHi, `${a.ident} ${f.type} ${f.mhz}`);
      assert.equal(Math.round(f.mhz * 1000) % comStep, 0, `${a.ident} ${f.type} step`);
      assert.ok(!seen.has(f.mhz), `${f.mhz} used twice`);
      assert.notEqual(f.mhz, 121.5, "121.5 is the emergency frequency");
      seen.add(f.mhz);
    }
  }
  for (const n of WORLD.navaids) {
    assert.ok(["VOR", "VOR/DME", "ILS"].includes(n.type), `${n.ident} ${n.type}: no NDB, no ADF`);
    assert.ok(n.mhz >= navLo && n.mhz <= navHi, `${n.ident} ${n.mhz}`);
    assert.equal(Math.round(n.mhz * 1000) % navStep, 0, `${n.ident} step`);
    const tenths = Math.floor(Math.round(n.mhz * 100) / 10) % 10;
    const locBand = n.mhz < 112;
    if (n.type === "ILS") assert.ok(locBand && tenths % 2 === 1, `${n.ident}: localizers use odd tenths 108-112`);
    else if (locBand) assert.ok(tenths % 2 === 0, `${n.ident}: a VOR below 112 uses even tenths`);
  }
  assert.ok(WORLD.navaids.some((n) => n.type === "VOR/DME" && /^[A-Z]{3}$/.test(n.ident)), "a VOR/DME with a 3-letter ident");
  const ils = WORLD.navaids.find((n) => n.type === "ILS");
  assert.equal(ils.apt, "XSDR");
  assert.equal(ils.rwy, "27");
  assert.equal(ils.crs, 270);
  assert.equal(ils.gs.angle_deg, 3.0);
  assert.ok(ils.gs.tch_ft > 0);
  assert.deepEqual(ils.markers.map((m) => m.type).sort(), ["M", "O"]);
  for (const i of WORLD.intersections) assert.match(i.ident, /^[A-Z]{5}$/);
  assert.deepEqual(WORLD.user_waypoints, []);
});

test("world.json: procedures resolve, geometry is consistent, ILS glide path meets the threshold", () => {
  const nav = make();   // createNav throws on an unknown fix, FAF/MAP outside the legs or a bad hold
  const home = nav.approaches("XSDR").map((a) => a.name);
  assert.ok(home.includes("ILS 27") && home.includes("RNAV GPS 09"), home.join());
  assert.deepEqual(nav.approaches("XNKL").map((a) => a.type), ["RNAV"]);
  assert.deepEqual(nav.approaches("XJBL"), []);
  for (const a of WORLD.airports) {
    for (const ap of a.procedures.approaches) {
      assert.ok(ap.transitions.some((t) => t.vtf && t.name === "VECTORS"), `${ap.name}: vectors to final`);
      const pos = (f) => nav.find(f, a.ident).pos;
      // CF legs are on the published course, and the final course points at the runway
      const all = ap.legs;
      for (let i = 1; i < all.length; i++) {
        if (all[i].type === "CF") assert.ok(angDiff(nav.brgDist(pos(all[i - 1].fix), pos(all[i].fix)).brg_deg, all[i].crs) < 0.5, `${ap.name} ${all[i].fix}`);
      }
      const thr = nav.runwayEnd(a.ident, ap.rwy);
      assert.ok(angDiff(thr.hdg, ap.final_crs) < 0.5, `${ap.name} final course`);
      // altitudes step down to the runway; FAF altitude on the 3 degree path (within 100 ft)
      const fafLeg = all.find((l) => l.fix === ap.faf);
      const dFaf = nav.brgDist(pos(ap.faf), thr.pos).dist_nm * NM / FT;
      const pathAlt = thr.elev_ft + 50 + Math.tan(3 * D2R) * dFaf;
      near(fafLeg.alt_ft, pathAlt, 100, `${ap.name} FAF on the path`);
      // terrain stays at least 500 ft below every leg altitude (sampled along each leg)
      const seq = [...ap.legs.slice(0, -1)];
      for (let i = 1; i < seq.length; i++) {
        const A = pos(seq[i - 1].fix);
        const B = pos(seq[i].fix);
        for (let k = 0; k <= 20; k++) {
          const q = [A[0] + (B[0] - A[0]) * k / 20, A[1] + (B[1] - A[1]) * k / 20];
          assert.ok(nav.terrainAt(q[0], q[1]) <= seq[i].alt_ft - 500, `${ap.name} terrain under ${seq[i].fix}`);
        }
      }
    }
  }
  const ils = aid("IXSD");
  const thr27 = nav.runwayEnd("XSDR", "27");
  const dGpi = Math.hypot(ils.gs.gpi[0] - thr27.pos[0], ils.gs.gpi[1] - thr27.pos[1]) / FT;
  near(Math.tan(ils.gs.angle_deg * D2R) * dGpi, ils.gs.tch_ft, 0.5, "TCH from the glide path origin");
  const om = ils.markers.find((m) => m.type === "O").pos;
  assert.deepEqual(om, fix("XRIMA").pos, "outer marker at the FAF");
});

test("terrain: flat inside airports, hills away from runways, peaks where the data says", () => {
  const nav = make();
  for (const a of WORLD.airports) {
    for (const r of a.runways) {
      for (let k = 0; k <= 10; k++) {
        const q = [r.a[0] + (r.b[0] - r.a[0]) * k / 10, r.a[1] + (r.b[1] - r.a[1]) * k / 10];
        assert.equal(nav.terrainAt(q[0], q[1]), a.elev_ft, `${a.ident} runway ${k}`);
      }
    }
    for (const h of WORLD.terrain.hills) {
      const d = Math.min(...a.runways.flatMap((r) => [r.a, r.b]).map((t) => Math.hypot(t[0] - h.x, t[1] - h.z)));
      if (d < h.r_m) assert.ok(Math.hypot(a.pos[0] - h.x, a.pos[1] - h.z) < 1, `${h.name_en} overlaps ${a.ident} without being its plateau`);
    }
  }
  const saqr = WORLD.terrain.hills[0];
  assert.equal(nav.terrainAt(saqr.x, saqr.z), WORLD.terrain.base_ft + saqr.h_ft);
  assert.equal(nav.terrainAt([0, 50000]), WORLD.terrain.base_ft);
});

// ------------------------------------------------------------------------------------------------ geometry
test("brgDist and latlon: bearings clockwise from north (x east, z south), 1 nm = 1852 m", () => {
  const nav = make();
  const o = [0, 0];
  const cases = [[[0, -NM], 0], [[NM, 0], 90], [[0, NM], 180], [[-NM, 0], 270], [[NM, -NM], 45], [[-NM, NM], 225]];
  for (const [q, b] of cases) {
    const r = nav.brgDist(o, q);
    near(r.brg_deg, b, 1e-9, `bearing to ${q}`);
    near(nav.brgDist(q, o).brg_deg, (b + 180) % 360, 1e-9, "reciprocal");
  }
  near(nav.brgDist(o, [3 * NM, -4 * NM]).dist_nm, 5, 1e-12);
  near(nav.brgDist("XSDR", "XNKL").brg_deg, 50, 0.01, "idents work too");
  assert.equal(nav.latlon(0, 0).text, "N00°00.00' E000°00.00'");
  assert.equal(nav.latlon(NM, 0).text, "N00°00.00' E000°01.00'");
  assert.equal(nav.latlon(-NM * 61.5, NM * 30.25).text, "S00°30.25' W001°01.50'");
  assert.equal(nav.latlon([0, -NM * 60]).text, "N01°00.00' E000°00.00'");
  const ll = nav.latlon(12345, -6789);
  const back = nav.fromLatLon(ll.lat, ll.lon);
  near(back.x, 12345, 1e-6);
  near(back.z, -6789, 1e-6);
});

test("find: airports, VOR, ILS, intersections, runway thresholds; unknown = null", () => {
  const nav = make();
  assert.equal(nav.find("XSDR").kind, "apt");
  assert.equal(nav.find("xdr").kind, "vor");
  assert.equal(nav.find("XDR").type, "VOR/DME");
  assert.equal(nav.find("IXSD").kind, "ils");
  assert.equal(nav.find("XRIMA").kind, "int");
  assert.deepEqual(nav.find("RW27", "XSDR").pos, apt("XSDR").runways[0].b);
  assert.equal(nav.find("RW27").apt, "XSDR", "a runway that only one airport has");
  assert.equal(nav.find("KXYZ"), null);
  assert.equal(nav.find("RW18", "XSDR"), null);
});

test("nearest: airports sorted by distance with bearing, best runway and frequencies; VOR, INT, FREQ lists", () => {
  const nav = make();
  const p = at(apt("XNKL").pos, 230, 3);       // 3 nm south-west of XNKL
  const l = nav.nearest("apt", p);
  assert.deepEqual(l.map((a) => a.ident), ["XNKL", "XSDR", "XJBL"]);
  for (let i = 1; i < l.length; i++) assert.ok(l[i].dist_nm >= l[i - 1].dist_nm);
  near(l[0].dist_nm, 3, 1e-9);
  near(l[0].brg_deg, 50, 1e-6);
  assert.equal(l[0].rwy.id, "05/23");
  assert.equal(l[0].rwy.len_ft, 4200);
  assert.ok(l[0].freqs.some((f) => f.type === "CTAF"));
  assert.equal(l[1].apr, "ILS");
  assert.equal(nav.nearest("apt", p, 1).length, 1);
  const v = nav.nearest("vor", [0, 0]);
  assert.deepEqual(v.map((x) => x.ident), ["XDR", "XJB"]);
  assert.equal(v[0].mhz, 113.9);
  const ints = nav.nearest("int", [0, 0], 3);
  assert.equal(ints.length, 3);
  for (let i = 1; i < ints.length; i++) assert.ok(ints[i].dist_nm >= ints[i - 1].dist_nm);
  const fr = nav.nearest("freq", [0, 0]);
  assert.equal(fr[0].apt, "XSDR");
  assert.equal(fr[0].type, "ATIS");
  assert.ok(fr.every((f, i) => i === 0 || f.dist_nm >= fr[i - 1].dist_nm));
});

// ------------------------------------------------------------------------------------------------ VOR / LOC / GS / markers / DME
test("VOR: radial, TO/FROM and deviation sign on both sides of the course", () => {
  const nav = make();
  const st = aid("XDR").pos;
  const alt = 3000;
  const pos = (dx, dz) => [st[0] + dx, st[1] + dz];
  // OBS 090. West of the station, inbound: TO. North of the course (pilot's left) -> fly right (+).
  let r = nav.vor("XDR", pos(-10 * NM, -0.5 * NM), alt, 90);
  assert.equal(r.inRange, true);
  assert.equal(r.toFrom, "TO");
  assert.ok(r.dots > 0, `north of an eastbound course: ${r.dots}`);
  near(r.radial_from, 360 - 87.14, 0.05);
  r = nav.vor("XDR", pos(-10 * NM, 0.5 * NM), alt, 90);
  assert.equal(r.toFrom, "TO");
  assert.ok(r.dots < 0, "south of it -> fly left");
  // East of the station, outbound on 090: FROM, same lateral rule.
  r = nav.vor("XDR", pos(10 * NM, -0.5 * NM), alt, 90);
  assert.equal(r.toFrom, "FROM");
  assert.ok(r.dots > 0);
  r = nav.vor("XDR", pos(10 * NM, 0.5 * NM), alt, 90);
  assert.equal(r.toFrom, "FROM");
  assert.ok(r.dots < 0);
  // On the radial: centred; 5 degrees off = 1 dot (default 5 deg per dot), full scale clamps at 2 dots.
  r = nav.vor("XDR", pos(10 * NM, 0), alt, 90);
  near(r.dots, 0, 1e-9);
  near(r.radial_from, 90, 1e-9);
  near(r.bearing_to, 270, 1e-9);
  r = nav.vor("XDR", at(st, 95, 10), alt, 90);
  near(r.dots, -1, 1e-9, "radial 095 with OBS 090");
  near(r.dev_dots(80), -2, 1e-9, "dev_dots(obs) as a function: right of the 080 course, clamped");
  near(r.dev_dots(110), 2, 1e-9, "left of the 110 course, clamped");
  assert.equal(r.to_from(275), "TO");
  // DME on the VOR/DME: slant range
  near(r.dme_nm, Math.hypot(10, (alt - aid("XDR").elev_ft) / (NM / FT)), 1e-9);
  // range and radio horizon: XJB (no DME, 25 nm) is not heard from the home ramp; XDR is
  assert.equal(nav.vor("XJB", [0, 0], 600).inRange, false);
  assert.equal(nav.vor("XJB", [0, 0], 600).dots, null);
  assert.equal(nav.vor("XDR", apt("XSDR").ramp_spot.pos, 600).inRange, true);
  assert.equal(nav.vor("XDR", at(st, 0, 39), 300).inRange, false, "below the radio horizon at 39 nm");
  assert.equal(nav.vor("XDR", at(st, 0, 39), 4500).inRange, true);
  assert.equal(nav.vor("XDR", at(st, 0, 41), 9000).inRange, false, "beyond the service range");
  assert.equal(nav.vor("XJB", at(aid("XJB").pos, 90, 5), 4000).dme_nm, null);
});

test("LOC and GS: deviation signs on both sides, full scale, glide path above/below, coverage", () => {
  const nav = make();
  const ils = aid("IXSD");
  const thr = nav.runwayEnd("XSDR", "27").pos;
  const gpi = ils.gs.gpi;
  const gsAlt = (p) => ils.gs.elev_ft + Math.tan(3 * D2R) * ((p[0] - gpi[0]) / FT);
  const p6 = at(thr, 90, 6);           // 6 nm on final (east of the runway)
  let l = nav.loc("IXSD", p6, gsAlt(p6));
  assert.equal(l.inRange, true);
  near(l.dev_dots, 0, 1e-9);
  assert.equal(l.gsValid, true);
  near(l.gs_dots, 0, 1e-6);
  near(l.dist_thr_nm, 6, 1e-6);
  // north of the centreline = right of an inbound (westbound) course -> fly left (-); south -> fly right (+)
  l = nav.loc("IXSD", [p6[0], -150], gsAlt(p6));
  assert.ok(l.dev_dots < 0, `north: ${l.dev_dots}`);
  l = nav.loc("IXSD", [p6[0], 150], gsAlt(p6));
  assert.ok(l.dev_dots > 0, `south: ${l.dev_dots}`);
  // full scale at loc_dev_deg_full
  const dAnt = p6[0] - ils.pos[0];
  l = nav.loc("IXSD", [p6[0], Math.tan((NAV_DEFAULTS.loc_dev_deg_full / 2) * D2R) * dAnt], gsAlt(p6));
  near(l.dev_dots, NAV_DEFAULTS.cdi_dots_full / 2, 1e-9, "south, half the full-scale angle = +1 dot");
  l = nav.loc("IXSD", [p6[0], -Math.tan(2 * NAV_DEFAULTS.loc_dev_deg_full * D2R) * dAnt], gsAlt(p6));
  near(l.dev_dots, -NAV_DEFAULTS.cdi_dots_full, 1e-9, "north, beyond full scale: clamped");
  near(l.dev_deg, -2 * NAV_DEFAULTS.loc_dev_deg_full, 1e-9, "dev_deg is not clamped");
  // above the glide path -> fly down (-), below -> fly up (+)
  l = nav.loc("IXSD", p6, gsAlt(p6) + 200);
  assert.ok(l.gs_dots < 0);
  l = nav.loc("IXSD", p6, gsAlt(p6) - 200);
  assert.ok(l.gs_dots > 0);
  near(nav.loc("IXSD", p6, gsAlt(p6) + 10000).gs_dots ?? 0, 0, 0, "far above: no glideslope");
  assert.equal(nav.loc("IXSD", p6, gsAlt(p6) + 10000).gsValid, false);
  // glideslope range 10 nm; behind the glide path origin: invalid; localizer still valid
  const p12 = at(thr, 90, 12);
  l = nav.loc("IXSD", p12, gsAlt(p12));
  assert.equal(l.inRange, true);
  assert.equal(l.gsValid, false);
  l = nav.loc("IXSD", [gpi[0] - 100, 0], 610);
  assert.equal(l.gsValid, false);
  // outside the sector / beyond range
  assert.equal(nav.loc("IXSD", at(thr, 0, 5), 3000).inRange, false, "north of the field");
  assert.equal(nav.loc("IXSD", at(thr, 90, 25), 5000).inRange, false);
  // back course (west of the antenna): received, flagged back, same needle sense in space
  l = nav.loc("IXSD", [ils.pos[0] - 5 * NM, -150], 3000);
  assert.equal(l.back, true);
  assert.ok(l.dev_dots < 0, "north side gives the same needle side on the back course");
  assert.equal(l.gsValid, false);
  // DME of the ILS
  near(nav.loc("IXSD", p6, gsAlt(p6)).dme, nav.dme("IXSD", p6, 90, 270, gsAlt(p6)).nm, 1e-9);
});

test("marker beacons: O over the outer marker, M over the middle marker, nothing between", () => {
  const nav = make();
  const ils = aid("IXSD");
  const om = ils.markers.find((m) => m.type === "O").pos;
  const mm = ils.markers.find((m) => m.type === "M").pos;
  const gsAlt = (x) => ils.gs.elev_ft + Math.tan(3 * D2R) * ((x - ils.gs.gpi[0]) / FT);
  // fly the glide path from 7 nm to the threshold, 50 m steps
  const seen = [];
  let omRun = 0;
  for (let x = om[0] + 3000; x >= 762; x -= 50) {
    const m = nav.loc("IXSD", [x, 0], gsAlt(x)).markers;
    if (m === "O") omRun++;
    if (seen[seen.length - 1] !== m) seen.push(m);
  }
  assert.deepEqual(seen, [null, "O", null, "M", null]);
  const omHalf = (gsAlt(om[0]) - 600) * FT * Math.tan(NAV_DEFAULTS.marker_cone_deg * D2R);
  near(omRun * 50, 2 * omHalf, 100, "outer marker heard over the cone width");
  assert.equal(nav.marker(om, 2300), "O");
  assert.equal(nav.marker(mm, 800), "M");
  assert.equal(nav.marker([om[0], 3000], 2300), null, "1.6 nm to the side");
  assert.equal(nav.marker(om, 600), null, "on the ground");
});

test("DME: slant range, closure speed and time to station", () => {
  const nav = make();
  const st = aid("XDR");
  const p = at(st.pos, 270, 12);
  const slant = Math.hypot(12, (3000 - st.elev_ft) / (NM / FT));
  let d = nav.dme("XDR", p, 120, 90, 3000);
  assert.equal(d.inRange, true);
  near(d.nm, slant, 1e-9);
  near(d.gs_kt, 120, 1e-9);
  near(d.min, (slant / 120) * 60, 1e-9);
  d = nav.dme("XDR", p, 120, 135, 3000);                   // 45 degrees off the station
  near(d.gs_kt, 120 * Math.cos(45 * D2R), 1e-9);
  d = nav.dme("XDR", p, 120, 0, 3000);                     // flying across: no closure
  near(d.gs_kt, 0, 1e-9);
  assert.equal(d.min, null);
  d = nav.dme("XDR", st.pos, 100, 0, st.elev_ft + NM / FT); // overhead at 1 nm height
  near(d.nm, 1, 1e-9);
  assert.equal(nav.dme("XJB", at(aid("XJB").pos, 0, 3), 100, 180, 3000).inRange, false, "VOR without DME");
  assert.equal(nav.dme("XDR", at(st.pos, 0, 60), 100, 180, 9000).inRange, false);
});

test("receiver: a NAV frequency gives the station in range (VOR or LOC), else nothing", () => {
  const nav = make();
  const r = nav.receiver(113.9, [0, 0], 3000, 20);
  assert.equal(r.kind, "VOR");
  assert.equal(r.ident, "XDR");
  assert.equal(nav.receiver(110.5, at([762, 0], 90, 6), 2500).kind, "LOC");
  assert.equal(nav.receiver(110.5, at([0, 0], 0, 8), 2500).kind, null, "outside the localizer sector");
  assert.equal(nav.receiver(116.4, [0, 0], 600).kind, null);
  assert.equal(nav.receiver(108.0, [0, 0], 3000).kind, null);
  assert.deepEqual(P.v("sys.nav_default_mhz"), [110.5, 113.9], "the trainer's default NAV pair = the home ILS and VOR");
  assert.deepEqual(P.v("sys.com_default_mhz"), [120.15, 118.5], "and the COM pair = home ATIS and tower");
});

// ------------------------------------------------------------------------------------------------ GPS
test("GPS: three-leg plan, DTK/DIS/ETE/XTK, CDI sign, sequencing in order, ENR/TERM scale", () => {
  const nav = make({ av_nav: { term_radius_nm: 8 } });   // a smaller TERM radius so ENR shows between the airports
  assert.equal(nav.fpl.load(["XSDR", "XDR", "XNAJM", "XNKL"]), true);
  assert.equal(nav.fpl.active, 1, "the leg from the departure airport");
  const home = [0, 0];
  let g = nav.gps(home, 0, 20, 600, 0);
  assert.equal(g.active.ident, "XDR");
  assert.equal(g.from.ident, "XSDR");
  near(g.dtk, nav.brgDist("XSDR", "XDR").brg_deg, 1e-9);
  near(g.dis_nm, nav.brgDist("XSDR", "XDR").dist_nm, 1e-9);
  assert.equal(g.ete_s, null, "no ETE parked");
  assert.equal(g.toFrom, "TO");
  assert.equal(g.cdi_scale, "TERM");
  assert.equal(g.fs_nm, NAV_DEFAULTS.cdi_fs_term_nm);
  // half a nm right of the course -> XTK +0.5, CDI full left at TERM 1.0 nm = -1 dot
  const dtk = g.dtk;
  const pr = at(at(home, dtk, 1), dtk + 90, 0.5);
  g = nav.gps(pr, 100, dtk, 3000, 0);
  near(g.xtk_nm, 0.5, 1e-9);
  near(g.dev_dots, -1, 1e-9);
  near(g.ete_s, (g.dis_nm / 100) * 3600, 1e-9);
  const pl = at(at(home, dtk, 1), dtk - 90, 0.25);
  g = nav.gps(pl, 100, dtk, 3000, 0);
  near(g.xtk_nm, -0.25, 1e-9);
  near(g.dev_dots, 0.5, 1e-9, "left of course -> fly right");
  // fly it
  const outs = fly(nav, { pos: [0, 0], trk: dtk }, { gs: 110, until: (o) => o.arrived, steps: 4000 });
  const seq = evs(outs).filter((e) => e.kind === "seq").map((e) => `${e.from}>${e.to}`);
  assert.deepEqual(seq, ["XDR>XNAJM", "XNAJM>XNKL"]);
  assert.ok(evs(outs).some((e) => e.kind === "arrive" && e.ident === "XNKL"));
  const scales = outs.map((o) => o.cdi_scale).filter((s, i, a) => i === 0 || s !== a[i - 1]);
  assert.deepEqual(scales, ["TERM", "ENR", "TERM"]);
  assert.ok(evs(outs).filter((e) => e.kind === "scale").length === 2);
  assert.ok(outs.every((o) => Math.abs(o.xtk_nm) < 1.2), "the kinematic aircraft stayed near the legs");
  // turn anticipation: XDR sequenced before reaching it (a 98 degree turn)
  const sAt = outs.findIndex((o) => o.events.some((e) => e.kind === "seq" && e.from === "XDR"));
  const dXdr = nav.brgDist(outs[sAt].p, "XDR").dist_nm;
  assert.ok(dXdr > 0.2 && dXdr < 1.5, `turn anticipation ${dXdr}`);
});

test("GPS: OBS mode holds the waypoint and flies the selected course; suspend and resume", () => {
  const nav = make();
  nav.fpl.load(["XSDR", "XDR", "XNAJM"]);
  const p = at(aid("XDR").pos, 180, 3);
  let g = nav.gps(p, 100, 0, 3000, 1);
  nav.fpl.setObs(true, 360);
  g = nav.gps(p, 100, 0, 3000, 1);
  assert.equal(g.obs, true);
  assert.equal(g.dtk, 0);
  near(g.xtk_nm, 0, 1e-6);
  // fly north through XDR and 3 nm beyond: no sequencing, FROM after passing
  const outs = fly(nav, { pos: p, trk: 0 }, { steps: 200 });
  assert.equal(evs(outs).filter((e) => e.kind === "seq").length, 0);
  assert.equal(outs[outs.length - 1].active.ident, "XDR");
  assert.equal(outs[outs.length - 1].toFrom, "FROM");
  nav.fpl.setObs(false);
  g = nav.gps(outs[outs.length - 1].p, 100, 0, 3000, 1);
  assert.equal(g.active.ident, "XNAJM", "OBS off: the passed waypoint sequences");
  nav.fpl.setSusp(true);
  assert.equal(nav.gps(g.active.pos, 100, 0, 3000, 1).suspended, true);
  nav.fpl.setSusp(false);
  assert.equal(nav.gps(g.active.pos, 100, 0, 3000, 1).suspended, false);
});

test("direct-to: from a position, with a course, into the plan, cancel to the closest leg", () => {
  const nav = make();
  const p = [5000, 9000];
  assert.equal(nav.fpl.directTo("XNKL", p), true);
  let g = nav.gps(p, 100, 0, 3000, 0);
  assert.equal(g.active.ident, "XNKL");
  assert.equal(g.dto, true);
  near(g.dtk, nav.brgDist(p, "XNKL").brg_deg, 1e-9);
  near(g.xtk_nm, 0, 1e-9);
  near(g.dis_nm, nav.brgDist(p, "XNKL").dist_nm, 1e-9);
  // with a course: the leg is the course line into the waypoint
  nav.fpl.directTo("XDR", p, 360);
  g = nav.gps(p, 100, 0, 3000, 0);
  assert.equal(g.dtk, 0);
  near(g.xtk_nm, (p[0] - aid("XDR").pos[0]) / NM, 1e-9, "east of the 360 course into XDR = right");
  assert.ok(g.dev_dots < 0);
  // off-plan direct-to: no sequencing at the waypoint, arrival event
  nav.fpl.directTo("XRIMA", p);
  const outs = fly(nav, { pos: p, trk: 90 }, { until: (o) => o.toFrom === "FROM", steps: 600 });
  assert.ok(evs(outs).some((e) => e.kind === "arrive" && e.ident === "XRIMA"));
  // direct-to a waypoint of the plan: the plan continues after it
  nav.fpl.load(["XSDR", "XDR", "XNAJM", "XNKL"]);
  nav.fpl.directTo("XNAJM", p);
  g = nav.gps(p, 100, 0, 3000, 0);
  assert.equal(g.active.ident, "XNAJM");
  assert.equal(nav.fpl.active, 2);
  const o2 = fly(nav, { pos: p, trk: g.dtk }, { until: (o) => o.events.some((e) => e.kind === "seq"), steps: 1200 });
  assert.equal(o2[o2.length - 1].events.find((e) => e.kind === "seq").to, "XNKL");
  // cancel: back on the closest leg
  nav.fpl.load(["XSDR", "XDR", "XNAJM", "XNKL"]);
  const mid = at(fix("XNAJM").pos, 50, 4);             // on the XNAJM-XNKL leg
  nav.fpl.directTo("XJBL", mid);
  assert.equal(nav.gps(mid, 100, 0, 3000, 0).active.ident, "XJBL");
  nav.fpl.cancelDirect(mid);
  g = nav.gps(mid, 100, 50, 3000, 0);
  assert.equal(g.active.ident, "XNKL");
  assert.equal(g.dto, false);
  assert.equal(nav.fpl.directTo("NOPE", mid), false);
});

test("flight plan editing: insert before the highlighted waypoint, remove, activate leg, invert, clear", () => {
  const nav = make();
  nav.fpl.load(["XSDR", "XNKL"]);
  assert.equal(nav.fpl.insert(1, "XNAJM"), true);
  assert.deepEqual(nav.fpl.legs.map((l) => l.ident), ["XSDR", "XNAJM", "XNKL"]);
  assert.equal(nav.fpl.activeWpt.ident, "XNAJM", "inserted into the active leg = the new TO");
  nav.fpl.insert(3, "XWARD");
  assert.equal(nav.fpl.insert(1, "ZZZZZ"), false);
  const legs = nav.fpl.legs;
  near(legs[2].dis_nm, nav.brgDist("XNAJM", "XNKL").dist_nm, 1e-9);
  near(legs[3].cum_nm, legs[1].dis_nm + legs[2].dis_nm + legs[3].dis_nm, 1e-9);
  assert.equal(legs[0].dtk, null);
  assert.equal(nav.fpl.activateLeg(2), true);
  assert.equal(nav.gps([0, 0], 100, 0, 3000, 0).from.ident, "XNAJM");
  assert.equal(nav.fpl.remove(1), true);                // before the active one
  assert.equal(nav.fpl.activeWpt.ident, "XNKL");
  assert.equal(nav.fpl.remove(1), true);                // the active one: the next becomes the TO
  assert.equal(nav.fpl.activeWpt.ident, "XWARD");
  nav.fpl.load(["XSDR", "XDR", "XNAJM", "XNKL"]);
  nav.fpl.loadApproach("XNKL", "RNAV GPS 05", "XNAJM");
  nav.fpl.invert();
  assert.deepEqual(nav.fpl.legs.map((l) => l.ident), ["XNKL", "XNAJM", "XDR", "XSDR"], "procedures removed");
  assert.equal(nav.fpl.approach, null);
  assert.equal(nav.fpl.activeWpt.ident, "XNAJM");
  nav.fpl.clear();
  assert.equal(nav.fpl.length, 0);
  const g = nav.gps([0, 0], 100, 0, 3000, 0);
  assert.equal(g.active, null);
  assert.equal(g.dev_dots, null);
});

test("approach: load with a transition, activate, sequence to the MAP, SUSP, missed approach, hold", () => {
  const nav = make();
  nav.fpl.load(["XNKL", "XSDR"]);
  assert.equal(nav.fpl.loadApproach("XSDR", "ILS 27", "XNAJM"), true);
  let legs = nav.fpl.legs;
  assert.deepEqual(legs.map((l) => l.ident), ["XNKL", "XSDR", "XNAJM", "XKAMR", "XRIMA", "RW27", "XSAMA"]);
  assert.equal(legs[1].skip, true, "the destination airport is replaced by the approach");
  assert.deepEqual(legs.map((l) => l.seg), ["enr", "enr", "apr", "apr", "apr", "apr", "mis"]);
  assert.deepEqual(legs.filter((l) => l.designated).map((l) => l.ident), ["XNAJM", "XKAMR", "XRIMA"], "auto-designated outside the FAF");
  assert.equal(legs.find((l) => l.faf).ident, "XRIMA");
  assert.equal(legs.find((l) => l.map).ident, "RW27");
  assert.equal(legs[6].hold.inbound_crs, 270);
  assert.equal(nav.fpl.activeWpt.ident, "XNAJM", "the leg that went to XSDR now goes to the approach");
  assert.equal(nav.fpl.loadApproach("XSDR", "ILS 99", null), false);
  assert.equal(nav.fpl.loadApproach("XSDR", "ILS 27", "NOPE"), false);

  // ACTIVATE: the first approach leg from the present position
  const p = at(fix("XNAJM").pos, 0, 6);
  nav.fpl.activateApproach(p);
  let g = nav.gps(p, 100, 180, 3000, 0);
  assert.equal(g.active.ident, "XNAJM");
  assert.equal(g.approach.active, true);
  assert.equal(g.approach.nav, "IXSD");
  assert.equal(g.approach.nav_mhz, aid("IXSD").mhz, "for the NAV1 auto-tune (CRG p17)");
  assert.equal(g.cdi_scale, "TERM");
  // fly it down the published altitudes
  const ils = aid("IXSD");
  const altFn = (q, last) => {
    if (!last || !last.active) return 3000;
    const idx = last.active.ident;
    if (idx === "XNAJM" || idx === "XKAMR") return idx === "XNAJM" ? 3000 : 2300;
    return Math.max(650, ils.gs.elev_ft + Math.tan(3 * D2R) * ((q[0] - ils.gs.gpi[0]) / FT));
  };
  const outs = fly(nav, { pos: p, trk: 180 }, { alt: altFn, until: (o) => o.suspended, steps: 2000 });
  const seq = evs(outs).filter((e) => e.kind === "seq").map((e) => e.to);
  assert.deepEqual(seq, ["XKAMR", "XRIMA", "RW27"]);
  const last = outs[outs.length - 1];
  assert.equal(last.susp_why, "map");
  assert.equal(last.active.ident, "RW27");
  assert.equal(last.cdi_scale, "APR");
  near(last.fs_nm, NAV_DEFAULTS.cdi_fs_apr_nm, 0);
  // APR from 2 nm before the FAF, TERM before that
  const iApr = outs.findIndex((o) => o.cdi_scale === "APR");
  near(nav.brgDist(outs[iApr].p, "XRIMA").dist_nm, NAV_DEFAULTS.apr_faf_nm, 0.05);
  // the ILS CDI capture condition came once, on the final, within 0.5 nm of the final course
  const caps = evs(outs).filter((e) => e.kind === "ils_capture");
  assert.equal(caps.length, 1);
  const iCap = outs.findIndex((o) => o.ils_capture);
  assert.ok(Math.abs(outs[iCap].p[1]) / NM <= NAV_DEFAULTS.ils_capture_nm + 1e-9);
  // after the MAP the guidance continues along the final course (FROM), no sequencing
  const more = fly(nav, { pos: last.p, trk: 270 }, { steps: 60 });
  assert.ok(more.every((o) => o.suspended && o.active.ident === "RW27" && o.toFrom === "FROM" && o.dtk === 270));
  // un-suspend = missed approach to XSAMA, then hold (SUSP again) on the inbound course
  nav.fpl.setSusp(false);
  g = nav.gps(more[more.length - 1].p, 90, 270, 1500, 1);
  assert.ok(g.events.some((e) => e.kind === "missed" && e.ident === "XSAMA"));
  assert.equal(g.active.ident, "XSAMA");
  assert.equal(g.approach.missed, true);
  assert.equal(g.cdi_scale, "TERM");
  assert.equal(g.suspended, false);
  const mis = fly(nav, { pos: more[more.length - 1].p, trk: 270 }, { gs: 90, until: (o) => o.suspended, steps: 800 });
  const h = mis[mis.length - 1];
  assert.equal(h.susp_why, "hold");
  assert.equal(h.hold.fix, "XSAMA");
  assert.equal(h.dtk, 270);
  assert.ok(mis.length > 30, "flew the missed approach for a while before the hold");
});

test("approach: ACTIVATE on load, vectors to final, missed approach by command, RNAV glide path", () => {
  const nav = make();
  // vectors to final: the final course through the FAF becomes the active leg
  assert.equal(nav.fpl.loadApproach("XSDR", "ILS 27", "VECTORS", { activate: true }), true);
  assert.deepEqual(nav.fpl.legs.map((l) => l.ident), ["XRIMA", "RW27", "XSAMA"]);
  const p = at(fix("XRIMA").pos, 90, 4);
  const pS = [p[0], 1.0 * NM];                 // 1 nm south of the final course (pilot's left inbound)
  let g = nav.gps(pS, 100, 360, 2500, 0);
  assert.equal(g.active.ident, "XRIMA");
  assert.equal(g.dtk, 270);
  assert.equal(g.from.label, "VTF");
  near(g.xtk_nm, -1, 1e-9);
  assert.ok(g.dev_dots > 0);
  assert.equal(g.ils_capture, false);
  g = nav.gps([p[0], 0.4 * NM], 100, 360, 2500, 0);
  assert.equal(g.ils_capture, true);
  // activate missed approach (PROC or go-around)
  assert.equal(nav.fpl.activateMissed(), true);
  g = nav.gps([500, 0], 80, 270, 900, 0);
  assert.equal(g.active.ident, "XSAMA");
  assert.equal(g.from.ident, "RW27");
  // RNAV GPS 05 at XNKL with its glide path
  nav.fpl.clear();
  nav.fpl.loadApproach("XNKL", "RNAV GPS 05", "VECTORS", { activate: true });
  const rw = nav.runwayEnd("XNKL", "05");
  const q = at(rw.pos, 230, 1.5);
  const pathAlt = rw.elev_ft + 50 + Math.tan(3 * D2R) * (1.5 * NM / FT);
  nav.gps(at(rw.pos, 230, 7), 100, 50, 2200, 1);   // sequences nothing yet
  g = nav.gps(at(rw.pos, 230, 4.6), 100, 50, 2200, 1);
  g = nav.gps(q, 100, 50, pathAlt, 1);
  assert.equal(g.active.ident, "RW05");
  assert.equal(g.cdi_scale, "APR");
  assert.equal(g.gp.valid, true);
  near(g.gp.dots, 0, 0.01);
  near(g.gp.dev_ft, 0, 0.5);
  assert.ok(nav.gps(q, 100, 50, pathAlt + 100, 0).gp.dots < 0, "above the glide path: fly down");
  assert.equal(g.ils_capture, false, "no ILS on an RNAV approach");
  // remove the approach
  assert.equal(nav.fpl.removeApproach(), true);
  assert.equal(nav.fpl.length, 0);
});

test("VNAV: target altitude, top of descent, required and target vertical speed, 1-minute event", () => {
  const nav = make();
  nav.fpl.load(["XSDR", "XDR", "XNAJM"]);
  nav.fpl.loadApproach("XNKL", "RNAV GPS 05", "XNAJM");
  const legs = nav.fpl.legs;
  const iXnajm = legs.findIndex((l) => l.ident === "XNAJM" && l.seg === "apr");
  assert.ok(legs[iXnajm].designated);
  assert.equal(legs[iXnajm - 1].ident, "XNAJM");
  assert.equal(legs[iXnajm - 1].skip, true, "the same fix twice in a row: no zero-length leg");
  const p = at(aid("XDR").pos, 0, 0.0);
  const gs = 120;
  let v = nav.vnav(p, 6500, gs);
  assert.equal(v.status, "before_tod");
  assert.equal(v.target.ident, "XNAJM");
  assert.equal(v.target.alt_ft, 3000);
  const t = Math.tan(NAV_DEFAULTS.vnav_fpa_deg * D2R);
  near(v.vs_tgt_fpm, -gs * (NM / FT) / 60 * t, 1e-6);
  const dist = v.target.dist_nm;
  near(v.tod_nm, dist - 3500 / (t * NM / FT), 1e-9);
  near(v.tod_s, (v.tod_nm / gs) * 3600, 1e-9);
  near(v.vs_req_fpm, -3500 / ((dist / gs) * 60), 1e-9);
  assert.equal(v.vdev_ft, null);
  // past the top of descent: vertical deviation from the path
  v = nav.vnav(p, 3000 + dist * (NM / FT) * t + 200, gs);
  assert.equal(v.status, "descent");
  near(v.vdev_ft, 200, 1e-6);
  // level below every constraint
  assert.equal(nav.vnav(p, 2000, gs).status, "level");
  // CRG "Vertical track" one minute before TOD while flying at 6500
  const outs = fly(nav, { pos: [0, 0], trk: 20 }, { gs, alt: 6500, until: (o) => o.vnav.status === "descent", steps: 2000 });
  const tod = evs(outs).filter((e) => e.kind === "tod_1min");
  assert.equal(tod.length, 1);
  const k = outs.findIndex((o) => o.events.some((e) => e.kind === "tod_1min"));
  near(outs[k].vnav.tod_s, 60, 1.5);
  // a designated en-route altitude entered by the pilot is a target too; un-designated is not
  nav.fpl.load(["XSDR", "XDR", "XNAJM"]);
  nav.fpl.loadApproach("XNKL", "RNAV GPS 05", "XNAJM");
  nav.fpl.setAlt(1, 4500);
  v = nav.vnav([0, 0], 6000, gs);
  assert.equal(v.target.ident, "XDR");
  nav.fpl.designate(1, false);
  assert.equal(nav.vnav([0, 0], 6000, gs).target.ident, "XNAJM");
  // direct-to with a VNAV altitude and offset
  nav.fpl.directTo("XRIMA", [0, 20000], null, { alt_ft: 3000, offset_nm: 2 });
  v = nav.vnav([0, 20000], 5000, gs);
  near(v.target.dist_nm, nav.brgDist([0, 20000], "XRIMA").dist_nm - 2, 1e-9);
});

// ------------------------------------------------------------------------------------------------ state
function scenario(nav) {
  nav.fpl.load(["XSDR", "XDR", "XNAJM"]);
  nav.fpl.loadApproach("XNKL", "RNAV GPS 05", "XNAJM", { activate: false });
  return fly(nav, { pos: [0, 0], trk: 20 }, { gs: 105, alt: 3000, steps: 900 });
}
test("determinism and serialize/restore: same inputs, same outputs; a restored plan continues identically", () => {
  const a = JSON.stringify(scenario(make()));
  const b = JSON.stringify(scenario(make()));
  assert.equal(a, b);
  const n1 = make();
  scenario(n1);
  const snap = n1.serialize();
  assert.doesNotThrow(() => JSON.stringify(snap));
  const n2 = make();
  n2.restore(JSON.parse(JSON.stringify(snap)));
  const go = (n) => fly(n, { pos: [20000, -15000], trk: 50 }, { gs: 105, alt: 3000, steps: 600 });
  assert.equal(JSON.stringify(go(n1)), JSON.stringify(go(n2)));
  assert.throws(() => n2.restore({}));
});

test("navCfg: av_nav block, rows or plain names; unknown or bad values keep the defaults", () => {
  assert.equal(make().cfg.cdi_fs_enr_nm, NAV_DEFAULTS.cdi_fs_enr_nm);
  assert.equal(make({ av_nav: { cdi_fs_enr_nm: 5 } }).cfg.cdi_fs_enr_nm, 5);
  assert.equal(make({ "av_nav.cdi_fs_term_nm": 0.8 }).cfg.cdi_fs_term_nm, 0.8);
  assert.equal(make([{ id: "av_nav.marker_cone_deg", value: 30 }]).cfg.marker_cone_deg, 30);
  assert.equal(make({ av_nav: { vor_range_nm: { value: 30 } } }).cfg.vor_range_nm, 30);
  assert.equal(make({ av_nav: { gs_dev_deg_full: -1 } }).cfg.gs_dev_deg_full, NAV_DEFAULTS.gs_dev_deg_full);
  assert.ok(Object.isFrozen(make().world.airports[0]));
  const bad = JSON.parse(JSON.stringify(WORLD));
  bad.airports[0].procedures.approaches[0].legs[1].fix = "NOFIX";
  assert.throws(() => createNav(bad), /NOFIX/);
});
