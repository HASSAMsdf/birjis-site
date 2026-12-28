// The outside world of the flight page in three.js (Phase 5, W3–W5; docs/flight-contract.md «Phase 5, lane 2»; decisions
// ق128–ق134): terrain chunks around the eye, sky, sun and haze; the airports' pavement, markings and buildings; the PAPI
// lights; the runway, threshold and taxiway lights at dusk and at night (Phase 6, ق164). Its own scene and camera with a floating
// origin, drawn under the cockpit (renderLayered). WebGLRenderer, plain ES module; the arrays come from world_geom.js (pure, tested
// in Node). What it looks like (phase 2 of the one cockpit, lane R5) is in: land.js (the made-up countryside, pure), world_gl.js (the
// shaders of the ground, the pavement and the paint, and the haze), sky3d.js (gradient, haze band, sun, clouds, stars),
// scatter3d.js (trees, houses, villages' lights), airfield3d.js (buildings, their shadows, the wind socks, tufts), acshadow.js (the
// aircraft's own shadow). All of it is only a picture: the flight model reads sim/ground.js and data/world.json as before.
//
//   const world = createWorld({ P, world: WORLD, ground, std?, quality?: "high" | "low", time?: "day" | "dusk" | "night" })
//     P       sim/params.js (world.vis_km)       WORLD   data/world.json     ground  createGround(WORLD, createNav(WORLD))
//     std     WORLD.standards (default)          quality "low" on phones: coarser chunks, fewer trees, a cheaper sky
//   world.scene, world.camera                     its own THREE.Scene and PerspectiveCamera (do not add the cockpit here)
//   world.update(eye, dt, { quat, fov, aspect, viewportH, near, kin, wind, t })   every frame, before render:
//       eye  = the camera's position in the WORLD frame ([x east, y MSL, z south], m; world_frame.js cameraPose), never a
//              rebased scene position; quat = its orientation [x, y, z, w] in the world frame; fov (deg, vertical) and
//              aspect as the cockpit camera's; viewportH (CSS px) for the PAPI dots; near (m) for a chase or tower view;
//              kin = fdm.kin() for the aircraft's shadow (none: no shadow); wind = { dir_deg, kt } for the wind socks and t = the
//              clock of their flutter (s; the same t: still).
//       Rebases the floating origin when the eye is REBASE_M from it, picks the terrain chunks, builds at most one per
//       call (BUILDS_PER_UPDATE; a base chunk that nothing covers yet goes first, and leaves a hole until it is built), merges
//       the chunks of each size into one mesh, colours the PAPI from papiLights(eye, site, std). The first update (nothing
//       drawn yet) builds the whole base cover at once (12–14 chunks): the page makes it when the screen opens or the
//       quality changes, outside its frame loop (plan §4: the chunks off the hot path, one per frame).
//   world.render(renderer)                        draws the world (clears colour and depth first)
//   renderLayered(renderer, world, scene, camera) the world, then the cockpit scene over it (depth cleared between; the
//                                                 cockpit scene's background is left out for that render) → { calls, triangles }
//   world.origin                                  the floating origin [x, y, z] (world frame)
//   world.toScene([x, y, z], v3?)                 a world point in scene coordinates (a THREE.Vector3)
//   world.place(object3d, [x, y, z]) / unplace(o) an object kept at that world point across rebases (added to world.scene)
//   world.setTime("day" | "dusk" | "night", { papi })   sky, haze, sun, ambient and the PAPI's intensity step; the airfield
//                                                 lights (sim/airfield_lights.js, one Points object) on at the times of
//                                                 standards lights.lit_times (dusk, night), hidden and not updated by day
//   world.setVisibility(km)                       the haze (exp² fog, 2 % contrast at that distance) and how far the
//                                                 terrain reaches
//   world.papi()                                  the last PAPI colours: [{ site, id, colour, white, intensity, dark }]
//   world.papiSpread()                            the screen-only spread of each bar in range: [{ site, k, sepPx, gapPx }]
//   world.stats()                                 (pending = terrain chunks and sections of trees still to build)
//                                                 { leaves, drawn, meshes, cached, pending, builds, forced, rebases,
//                                                   origin, triangles, buildMs, time, papiMode, vis_km, eye, airports,
//                                                   lamps: { n, on, lit, seen: { colour: count } } (the airfield lights:
//                                                   how many, on now, drawn in the last update, by the colour each shows),
//                                                   frameBuilds, maxFrameBuilds, frameMerges, mergeMs, updateMs } (the
//                                                   last update's builds and merges, the most builds in one update
//                                                   since the first, the last merge's and the last update's ms),
//                                                   scatter: { sections, left, built, buildMs, trees, near, houses, … }
//   world.sites, world.height(x, z), world.elevFt(x, z)   the PAPI sites; the terrain height (m MSL, ft MSL)
//   world.dispose()                               frees every geometry, material and texture it made
//
// No shadow maps (phones and desktops alike), nothing fetched: the one noise texture is computed (world_geom.noisePixels). Colours and lights are
// UI constants; the visibility is a row of data/c172s-training-values.json (world.vis_km, a game value).

import * as THREE from "three";
import { papiSites } from "../../../sim/papi.js";
import { airfieldLights, lightColour } from "../../../sim/airfield_lights.js";
import { FT } from "../../../sim/atmosphere.js";
import {
  terrainLeaves, coverNodes, chunkArrays, mergeChunks, groundContext, groundBase, rebase, pavementArrays, markingArrays,
  structureArrays, sockSites, papiHousingArrays, papiLens, papiDots, papiSpread, dotPx, papiFade, fogDensity, fogReach, noisePixels, PAVE_COL,
  lampPx, lampAlpha, LAMP_RGB, DOT_PX, DOT_SEP_FILL, T_SEGS, T_BASE_M, REBASE_M, REBASE_GRID_M,
} from "./world_geom.js";
import { createWorldGL } from "./world_gl.js";
import { createSky } from "./sky3d.js";
import { createScatter } from "./scatter3d.js";
import { createAirfield } from "./airfield3d.js";
import { createAircraftShadow } from "./acshadow.js";

// ---------------------------------------------------------------------------------------------------- method constants
// the world camera's near plane (m): the cockpit is drawn in its own pass, so the world's depth range starts here
const NEAR_M = 1;
// the camera's far plane: FAR_K × the visibility (the exp² haze leaves 1 % of the contrast at 1.09 × the visibility)
const FAR_K = 1.25;
// the terrain chunks reach where the haze leaves this much of the contrast
const TERRAIN_LEFT = 0.01;
// the chunk selection is redone when the eye has moved this far (m) or its height above the ground changed this much
const RESELECT_M = 8, RESELECT_AGL_K = 0.05;
// at most this many chunks kept built (the least recently drawn go first)
const CACHE_MAX = 320;
// at most this many chunks built per update after the first (plan §4 «Performance»: one per frame)
export const BUILDS_PER_UPDATE = 1;
// pavement and paint: a lift above the flat ground (m) and a polygon offset (factor, units), so that neither fights the
// terrain or each other in the depth buffer at a distance
const LIFT_PAVE = 0.03, LIFT_MARK = 0.06;
const OFF_PAVE = [-1, -2], OFF_MARK = [-2, -6];
// an airport is drawn while the eye is within the terrain's reach plus this (m)
const APT_MARGIN_M = 3000;
// the PAPI dots are pulled this fraction of their distance towards the eye before the depth test: a lens half a metre over
// flat ground is below a pixel above it beyond a few kilometres, and the ground in front would hide half the dot
const DOT_PULL = 0.12;
// the noise texture of the shaders: size (px, a power of two)
const NOISE_PX = 256;
// trees and houses: the time a frame may give to building what came near (ms), in a frame that built no terrain chunk
const THINGS_MS = 2.5;
// tufts of grass are drawn with the eye this near to an airport's middle and this low over its field (m)
const TUFT_FROM_M = [4000, 40];

// ---------------------------------------------------------------------------------------------------- UI constants
// the times of day: sky (zenith, horizon = the haze toward the sun, anti = the haze away from it, far = the share of the haze
// that far ground keeps, so that the horizon is a line), the sun (colour, intensity, elevation and azimuth in degrees), the
// ambient hemisphere (sky, ground, intensity), the PAPI intensity step (sim/papi.js modes); sky.*: the sun's or the moon's disc
// and glow, the clouds (how much, from which density) and the stars (sky3d.js); shadow = how dark a shadow is, lit = how
// bright the villages' windows and lamps are (0: off)
export const TIMES = {
  day: { zenith: "#3f78be", horizon: "#cfdfeb", anti: "#bfd3e6", far: [0.925, 0.937, 0.952], sun: ["#fff3df", 2.4, 52, 150], hemi: ["#d6e6ff", "#6e6650", 1.25], papi: "day",
    sky: { glow: "#fffaf0", glow_k: 0.5, disc: "#ffffff", disc_deg: 0.7, cloud: 0.62, cloud_from: 0.5 }, shadow: 0.5, lit: 0 },
  dusk: { zenith: "#2b3f70", horizon: "#e9a56b", anti: "#8f86a0", far: [0.66, 0.66, 0.74], sun: ["#ffc183", 1.5, 6, 255], hemi: ["#8a93b8", "#3a3328", 0.7], papi: "night_high",
    sky: { glow: "#ffb060", glow_k: 0.55, disc: "#fff0c8", disc_deg: 0.8, cloud: 0.5, cloud_from: 0.47 }, shadow: 0.42, lit: 0.75 },
  night: { zenith: "#04060c", horizon: "#151d2d", anti: "#121929", far: [0.52, 0.52, 0.56], sun: ["#9db0d6", 0.22, 40, 200], hemi: ["#2a3550", "#0b0c10", 0.28], papi: "night_high",
    sky: { glow: "#5a6a8c", glow_k: 0.16, disc: "#e4e8ee", disc_deg: 0.45, cloud: 0.1, cloud_from: 0.55, stars: true }, shadow: 0, lit: 1 },
};
// the paint: runway white and taxiway yellow (AC 150/5340-1M names the colours, not these shades)
const PAINT = { white: "#e8e8e2", yellow: "#e0b52e" };
// the PAPI's two colours as seen (sRGB; the shader writes them as they are)
const DOT_WHITE = [1.0, 0.97, 0.9], DOT_RED = [1.0, 0.12, 0.08];

const isNum = (v) => typeof v === "number" && Number.isFinite(v);

export function createWorld(opts = {}) {
  const { P, world: W, ground } = opts;
  if (!P || typeof P.v !== "function") throw new Error("world: createWorld({ P }) needs sim/params.js");
  if (!W || !Array.isArray(W.airports)) throw new Error("world: createWorld({ world }) needs data/world.json");
  if (!ground || typeof ground.height !== "function") throw new Error("world: createWorld({ ground }) needs sim/ground.js createGround()");
  const std = opts.std || W.standards;
  const quality = opts.quality === "low" ? "low" : "high";
  const SEGS = T_SEGS[quality];
  let vis_m = (isNum(opts.vis_km) ? opts.vis_km : P.v("world.vis_km")) * 1000;
  let reach = fogReach(vis_m, TERRAIN_LEFT);

  const scene = new THREE.Scene();
  scene.name = "world";
  scene.matrixWorldAutoUpdate = true;
  const camera = new THREE.PerspectiveCamera(55, 1, NEAR_M, FAR_K * vis_m);
  camera.name = "world-camera";
  const fog = new THREE.FogExp2("#c4d7e8", fogDensity(vis_m));
  scene.fog = fog;
  const own = { geo: new Set(), mat: new Set(), tex: new Set() };
  const G = (g) => (own.geo.add(g), g), M = (m) => (own.mat.add(m), m);

  // ---- the shaders' noise, computed (world_geom.noisePixels), and the shaders (world_gl.js)
  const noise = new THREE.DataTexture(noisePixels(NOISE_PX), NOISE_PX, NOISE_PX, THREE.RGBAFormat);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.magFilter = THREE.LinearFilter; noise.minFilter = quality === "low" ? THREE.LinearMipmapNearestFilter : THREE.LinearMipmapLinearFilter; noise.generateMipmaps = true;
  noise.anisotropy = 1;   // the shaders choose the level themselves (world_gl.js NOISE_GLSL)
  noise.needsUpdate = true;
  own.tex.add(noise);
  const gl = createWorldGL({ quality, noise });

  // ---- sky (follows the camera), sun, ambient
  const sky = createSky({ quality, U: gl.U, own });
  scene.add(sky.group);
  const sun = new THREE.DirectionalLight("#ffffff", 1); sun.name = "sun";
  const hemi = new THREE.HemisphereLight("#ffffff", "#444444", 1); hemi.name = "ambient";
  scene.add(sun, sun.target, hemi);

  // ---- materials
  const terrainMat = M(gl.terrain());
  const paveMat = M(gl.pave({ color: PAVE_COL, polygonOffset: true, polygonOffsetFactor: OFF_PAVE[0], polygonOffsetUnits: OFF_PAVE[1] }));
  const paint = (c) => M(gl.paint({ color: c, polygonOffset: true, polygonOffsetFactor: OFF_MARK[0], polygonOffsetUnits: OFF_MARK[1] }));
  const paintMat = { white: paint(PAINT.white), yellow: paint(PAINT.yellow) };
  const field3d = createAirfield({ gl, own }), boxMat = field3d.boxMat;
  scene.add(field3d.sock); if (field3d.tufts) scene.add(field3d.tufts);

  // ---- the floating origin and the objects kept at world points
  let origin = [0, 0, 0];
  const placed = new Map();   // object3d → world point
  const setAt = (o, p) => o.position.set(p[0] - origin[0], p[1] - origin[1], p[2] - origin[2]);
  let rebases = 0, fieldAt = null;
  function doRebase(o) {
    origin = o; rebases++;
    gl.U.uOrg.value.set(o[0], o[2]); fieldAt = null;
    for (const [obj, p] of placed) setAt(obj, p);
  }

  // ---- terrain
  const ctx = groundContext(W);
  const hAt = (x, z) => ground.height(x, z);
  const cAt = (x, z, h, ny, cell) => groundBase(x, z, h, ny, cell, ctx);
  const cache = new Map();   // key → { node, arr, used }
  const levels = new Map();  // size → { mesh, sig }
  let leaves = [], lastSel = null, frame = 0, builds = 0, forced = 0, buildMs = 0, pending = 0;
  let frameBuilds = 0, maxFrameBuilds = 0, frameMerges = 0, mergeMs = 0, updateMs = 0, firstDone = false;
  const terrainGroup = new THREE.Group(); terrainGroup.name = "terrain"; scene.add(terrainGroup);
  function build(node) {
    const t0 = performance.now();
    const arr = chunkArrays(node, hAt, cAt, SEGS);
    buildMs = performance.now() - t0;
    cache.set(node.key, { node, arr, used: frame });
    builds++; frameBuilds++;
  }
  function geometryOf(a) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(a.pos, 3));
    if (a.nrm) g.setAttribute("normal", new THREE.BufferAttribute(a.nrm, 3));
    if (a.col) g.setAttribute("color", new THREE.BufferAttribute(a.col, 3));
    if (a.lit) g.setAttribute("lit", new THREE.BufferAttribute(a.lit, 1));
    if (a.fw) g.setAttribute("fieldW", new THREE.BufferAttribute(a.fw, 1));
    if (a.idx) g.setIndex(new THREE.BufferAttribute(a.idx, 1));
    return G(g);
  }
  function terrain(eye) {
    const agl = Math.max(0, eye[1] - hAt(eye[0], eye[2]));
    if (!lastSel || Math.hypot(eye[0] - lastSel.x, eye[2] - lastSel.z) > RESELECT_M || Math.abs(agl - lastSel.agl) > Math.max(5, RESELECT_AGL_K * lastSel.agl) || lastSel.reach !== reach) {
      leaves = terrainLeaves(eye, { far_m: reach, agl_m: agl });
      lastSel = { x: eye[0], z: eye[2], agl, reach };
    }
    let cov = coverNodes(leaves, (k) => cache.has(k), T_BASE_M);
    frameBuilds = 0;
    if (!firstDone) {   // the first update: the whole base cover at once (the page makes it before its frame loop)
      for (const n of cov.force) { build(n); forced++; }
    } else if (cov.force.length) { build(cov.force[0]); forced++; }   // a base chunk nothing covers goes first
    if (frameBuilds < BUILDS_PER_UPDATE && cov.need.length) build(cov.need[0]);
    if (frameBuilds) cov = coverNodes(leaves, (k) => cache.has(k), T_BASE_M);
    if (firstDone) maxFrameBuilds = Math.max(maxFrameBuilds, frameBuilds);
    firstDone = true;
    pending = new Set([...cov.need, ...cov.force].map((n) => n.key)).size;
    // group by size; a size whose set changed gets a new merged mesh (anchor = the origin now); a base chunk not built yet
    // (one waiting its turn) is left out: a hole far out in the haze for a frame or two
    const bySize = new Map();
    for (const n of cov.draw) { const e = cache.get(n.key); if (!e) continue; e.used = frame; if (!bySize.has(n.size)) bySize.set(n.size, []); bySize.get(n.size).push(e); }
    for (const [size, L] of levels) if (!bySize.has(size)) { terrainGroup.remove(L.mesh); placed.delete(L.mesh); L.mesh.geometry.dispose(); own.geo.delete(L.mesh.geometry); levels.delete(size); }
    frameMerges = 0;
    for (const [size, list] of bySize) {
      const sig = list.map((e) => e.node.key).sort().join("|");
      const L = levels.get(size);
      if (L && L.sig === sig) continue;
      const anchor = origin.slice();
      const m0 = performance.now();
      const g = geometryOf(mergeChunks(list, anchor));
      mergeMs = performance.now() - m0; frameMerges++;
      if (L) { L.mesh.geometry.dispose(); own.geo.delete(L.mesh.geometry); L.mesh.geometry = g; L.sig = sig; placed.set(L.mesh, anchor); setAt(L.mesh, anchor); }
      else {
        const mesh = new THREE.Mesh(g, terrainMat); mesh.name = `terrain-${size}`; mesh.matrixAutoUpdate = true;
        terrainGroup.add(mesh); placed.set(mesh, anchor); setAt(mesh, anchor);
        levels.set(size, { mesh, sig });
      }
    }
    if (cache.size > CACHE_MAX) {
      const drawn = new Set(cov.draw.map((n) => n.key));
      const old = [...cache.entries()].filter(([k]) => !drawn.has(k)).sort((a, b) => a[1].used - b[1].used);
      for (const [k] of old.slice(0, cache.size - CACHE_MAX)) cache.delete(k);
    }
  }

  // ---- airports: pavement, paint, boxes (and the PAPI housings); one group each, kept at its reference point
  const sites = papiSites(W, std);
  const airports = [];
  for (const apt of W.airports) {
    const p = Array.isArray(apt.pos) ? apt.pos : [apt.pos.x, apt.pos.z];
    const anchor = [p[0], 0, p[1]];
    const grp = new THREE.Group(); grp.name = `airport-${apt.ident}`;
    const pv = pavementArrays(apt, anchor, LIFT_PAVE);
    const up = (n) => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a[i * 3 + 1] = 1; return a; };
    const pave = new THREE.Mesh(geometryOf({ pos: pv.pos, nrm: up(pv.pos.length / 3) }), paveMat); pave.name = "pavement"; pave.renderOrder = -1;   // before the ground: its pixels are then not shaded twice
    const mk = markingArrays(apt, std, anchor, LIFT_MARK);
    const white = new THREE.Mesh(geometryOf({ pos: mk.white, nrm: up(mk.white.length / 3) }), paintMat.white); white.name = "paint-white"; white.renderOrder = 1;
    const yellow = new THREE.Mesh(geometryOf({ pos: mk.yellow, nrm: up(mk.yellow.length / 3) }), paintMat.yellow); yellow.name = "paint-yellow"; yellow.renderOrder = 1;
    const st = structureArrays(apt, anchor, std), hs = papiHousingArrays(sites.filter((s) => s.apt === apt.ident), anchor);
    const bx = { pos: new Float32Array([...st.pos, ...hs.pos]), nrm: new Float32Array([...st.nrm, ...hs.nrm]), col: new Float32Array([...st.col, ...hs.col]), lit: new Float32Array([...st.lit, ...hs.lit]) };
    const boxes = new THREE.Mesh(geometryOf(bx), boxMat); boxes.name = "structures";
    grp.add(pave, white, yellow, boxes, field3d.shadowMesh(apt, anchor));
    scene.add(grp); placed.set(grp, anchor); setAt(grp, anchor);
    airports.push({ ident: apt.ident, grp, x: p[0], z: p[1], rects: { white: mk.nWhite, yellow: mk.nYellow }, tris: pv.tris + mk.white.length / 9 + mk.yellow.length / 9 + bx.pos.length / 9 });
  }

  // the shaders' airport: the nearest one (its runway's frame carries the seams, the rubber and the mown strips)
  function nearField(eye) {
    let k = 0, d = Infinity;
    airports.forEach((a, i) => { const e = Math.hypot(eye[0] - a.x, eye[2] - a.z); if (e < d) { d = e; k = i; } });
    const y = W.airports.length ? W.airports[k].elev_ft * FT : 0; field3d.setTufts(d < TUFT_FROM_M[0] && eye[1] - y < TUFT_FROM_M[1] ? y - origin[1] : null);
    if (fieldAt === k) return;
    fieldAt = k; gl.setField(W.airports[k], origin);
    field3d.setSocks(sockSites(W.airports[k]), W.airports[k].elev_ft * FT, origin);
  }

  // ---- the countryside: trees, houses, their shadows and the villages' lights (land.js, scatter3d.js)
  const things = createScatter({ gl, quality, world: W, height: hAt, own });
  scene.add(things.group);
  let thingsLeft = 0;

  // ---- the aircraft's own shadow (acshadow.js), from the seat and from outside
  const acShadow = createAircraftShadow({ P, gl, own, height: hAt });
  scene.add(acShadow.mesh);

  // ---- the PAPI lights: one Points object for every unit of every site
  const lens = sites.flatMap((s) => papiLens(s));
  const nDots = lens.length;
  const dotGeo = G(new THREE.BufferGeometry());
  const dotPos = new Float32Array(nDots * 3), dotCol = new Float32Array(nDots * 3), dotSize = new Float32Array(nDots), dotA = new Float32Array(nDots);
  dotGeo.setAttribute("position", new THREE.BufferAttribute(dotPos, 3));
  dotGeo.setAttribute("dotColor", new THREE.BufferAttribute(dotCol, 3));
  dotGeo.setAttribute("dotSize", new THREE.BufferAttribute(dotSize, 1));
  dotGeo.setAttribute("dotAlpha", new THREE.BufferAttribute(dotA, 1));
  const dotMat = M(new THREE.ShaderMaterial({
    uniforms: { pull: { value: DOT_PULL }, dpr: { value: 1 } },
    vertexShader: `attribute vec3 dotColor; attribute float dotSize; attribute float dotAlpha; uniform float pull; uniform float dpr;
      varying vec3 vCol; varying float vA;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); mv.xyz *= (1.0 - pull); gl_Position = projectionMatrix * mv;
        gl_PointSize = dotAlpha > 0.0 ? dotSize * dpr : 0.0; vCol = dotColor; vA = dotAlpha; }`,
    fragmentShader: `varying vec3 vCol; varying float vA;
      void main() { vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; if (r > 1.0 || vA <= 0.0) discard;
        float core = 1.0 - smoothstep(0.35, 0.75, r); float halo = 1.0 - smoothstep(0.6, 1.0, r);
        gl_FragColor = vec4(mix(vCol, vec3(1.0), core * 0.25), vA * max(core, halo * 0.55)); }`,
    transparent: true, depthWrite: false, depthTest: true, fog: false,
  }));
  const dots = new THREE.Points(dotGeo, dotMat); dots.name = "papi-lights"; dots.frustumCulled = false; dots.renderOrder = 5;
  scene.add(dots);
  let papiNow = [], spreadNow = [], papiMode = "day";
  // the top intensity of the step in use: 1 by day, papi.night_frac at night (sim/papi.js scales the same way)
  const stepTop = () => { const f = std.papi && std.papi.night_frac; const v = (f && (f.v || f)) || [1, 1]; return papiMode === "day" ? 1 : papiMode === "night_low" ? Math.min(...v) : Math.max(...v); };
  const papiRange = () => { const r = std.papi && std.papi.range_sm; const v = r && (r.v || r); return (papiMode === "day" ? v[0] : v[1]) * 1609.344; };
  function papi(eye, viewportH) {
    const range = papiRange();
    const near = sites.map((s) => Math.hypot(eye[0] - s.units[0].pos_w[0], eye[2] - s.units[0].pos_w[2]) < range * 1.05);
    const live = sites.filter((s, i) => near[i]);
    const L = live.length ? papiDots(eye, live, std, papiMode) : [];
    papiNow = L;
    const pxPerRad = viewportH / (2 * Math.tan((camera.fov * Math.PI) / 360));
    spreadNow = [];
    let k = 0, li = 0;
    for (let si = 0; si < sites.length; si++) {
      const n = sites[si].units.length, mine = lens.slice(k, k + n);
      const sp = papiSpread(mine, eye, pxPerRad, viewportH);   // UI aid (world_geom.DOT_SEP_PX): the drawing only
      if (near[si]) spreadNow.push({ site: `${sites[si].apt} ${sites[si].end}`, k: sp.k, sepPx: sp.sepPx, gapPx: sp.gapPx });
      for (let u = 0; u < n; u++, k++) {
        const p = lens[k], c = sp.pivot;
        for (let i = 0; i < 3; i++) dotPos[k * 3 + i] = c[i] + (p[i] - c[i]) * sp.k - origin[i];
        if (!near[si]) { dotA[k] = 0; continue; }
        const l = L[li++], d = Math.hypot(eye[0] - p[0], eye[1] - p[1], eye[2] - p[2]);
        if (l.dark) { dotA[k] = 0; continue; }
        const rel = Math.min(1, l.intensity / stepTop());   // of this intensity step's own top (the eye adapts at night)
        const w = l.white;
        for (let c3 = 0; c3 < 3; c3++) dotCol[k * 3 + c3] = DOT_RED[c3] + (DOT_WHITE[c3] - DOT_RED[c3]) * w;
        dotSize[k] = Math.min(dotPx(d, viewportH, rel) * (papiMode === "day" ? 1 : 1.25), Math.max(DOT_PX[0], DOT_SEP_FILL * sp.gapPx));
        dotA[k] = papiFade(d, range) * (0.55 + 0.45 * Math.sqrt(Math.min(1, rel)));
      }
    }
    for (const n of ["position", "dotColor", "dotSize", "dotAlpha"]) dotGeo.attributes[n].needsUpdate = true;
  }

  // ---- the airfield lights (ق164): one Points object for every light of every airport, the PAPI's dot shader; on at dusk and
  // at night only (standards lights.lit_times), each light's colour toward the eye (sim/airfield_lights.js lightColour), its
  // size by the distance and its system (lights.dot_rel), its opacity by the haze; an airport out of reach draws none
  const lamps = airfieldLights(W, std);
  const LS = std.lights || {};
  const lv = (k, d) => { const e = LS[k]; return e === undefined ? d : e && typeof e === "object" && "v" in e ? e.v : e; };
  const litTimes = lv("lit_times", ["dusk", "night"]), lampRel = lv("dot_rel", {});
  const nLamps = lamps.length, lampApt = lamps.map((l) => airports.findIndex((a) => a.ident === l.apt));
  const lampGeo = G(new THREE.BufferGeometry());
  const lampPos = new Float32Array(nLamps * 3), lampCol = new Float32Array(nLamps * 3), lampSize = new Float32Array(nLamps), lampA = new Float32Array(nLamps);
  lampGeo.setAttribute("position", new THREE.BufferAttribute(lampPos, 3));
  lampGeo.setAttribute("dotColor", new THREE.BufferAttribute(lampCol, 3));
  lampGeo.setAttribute("dotSize", new THREE.BufferAttribute(lampSize, 1));
  lampGeo.setAttribute("dotAlpha", new THREE.BufferAttribute(lampA, 1));
  const lampObj = new THREE.Points(lampGeo, dotMat); lampObj.name = "airfield-lights"; lampObj.frustumCulled = false; lampObj.renderOrder = 5;
  lampObj.visible = false;
  scene.add(lampObj);
  let lampsOn = false, lampOrigin = null, lampLit = 0, lampSeen = {};
  function airfield(eye, viewportH) {
    lampObj.visible = lampsOn && nLamps > 0;
    if (!lampObj.visible) { lampLit = 0; lampSeen = {}; return; }
    if (!lampOrigin || lampOrigin.some((v, i) => v !== origin[i])) {
      for (let k = 0; k < nLamps; k++) for (let i = 0; i < 3; i++) lampPos[k * 3 + i] = lamps[k].pos_w[i] - origin[i];
      lampOrigin = origin.slice();
      lampGeo.attributes.position.needsUpdate = true;
    }
    lampLit = 0; lampSeen = {};
    for (let k = 0; k < nLamps; k++) {
      const l = lamps[k], a = airports[lampApt[k]];
      if (!a || !a.grp.visible) { lampA[k] = 0; continue; }
      const p = l.pos_w, d = Math.hypot(eye[0] - p[0], eye[1] - p[1], eye[2] - p[2]);
      const al = lampAlpha(d, vis_m, camera.far);
      if (!(al > 0.01)) { lampA[k] = 0; continue; }
      const c = lightColour(l, eye), rgb = LAMP_RGB[c] || LAMP_RGB.white;
      for (let i = 0; i < 3; i++) lampCol[k * 3 + i] = rgb[i];
      lampSize[k] = lampPx(d, viewportH, lampRel[l.sys] ?? 1);
      lampA[k] = al;
      lampLit++; lampSeen[c] = (lampSeen[c] || 0) + 1;
    }
    for (const n of ["dotColor", "dotSize", "dotAlpha"]) lampGeo.attributes[n].needsUpdate = true;
  }

  // ---- time of day and haze
  let timeName = "day", sunDir = [0, 1, 0];
  const srgb = (hex) => { const n = new THREE.Color(hex).getHex(THREE.SRGBColorSpace); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  function haze() {
    const T = TIMES[timeName];
    gl.setHaze({ sky: srgb(T.horizon), anti: srgb(T.anti), ground: T.far, zenith: srgb(T.zenith), sun: sunDir, density: fog.density, sunColour: new THREE.Color(T.sun[0]).multiplyScalar(T.sun[1] / 2).toArray() });
  }
  function setTime(name, o = {}) {
    const T = TIMES[name];
    if (!T) throw new Error(`world: setTime("${name}"): day, dusk or night`);
    timeName = name;
    const hor = new THREE.Color(T.horizon);
    fog.color.copy(hor);
    scene.background = hor.clone();
    const [sc, si, el, az] = T.sun, e = (el * Math.PI) / 180, a = (az * Math.PI) / 180;
    sun.color.set(sc); sun.intensity = si;
    sun.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).multiplyScalar(1000);
    sun.target.position.set(0, 0, 0);
    hemi.color.set(T.hemi[0]); hemi.groundColor.set(T.hemi[1]); hemi.intensity = T.hemi[2];
    sunDir = sun.position.clone().normalize().toArray();
    haze(); sky.setTime(T, vis_m); things.setTime(T, sunDir); field3d.setTime(T, sunDir); acShadow.setTime(T, sunDir);
    papiMode = o.papi || T.papi;
    lampsOn = litTimes.includes(name);
  }
  function setVisibility(km) {
    if (!(km > 0)) throw new Error("world: setVisibility(km > 0)");
    vis_m = km * 1000; reach = fogReach(vis_m, TERRAIN_LEFT);
    fog.density = fogDensity(vis_m); haze(); sky.setVis(vis_m);
    camera.far = FAR_K * vis_m; camera.updateProjectionMatrix();
  }
  setTime(opts.time || "day");

  // ---- the frame
  let viewH = 800, lastEye = null, dpr = 1;
  const q = new THREE.Quaternion();
  function update(eye, dt, o = {}) {
    if (!Array.isArray(eye) || eye.length !== 3 || !eye.every(isNum)) throw new Error("world: update(eye = [x, y, z] in the world frame, dt, opts)");
    frame++;
    const u0 = performance.now();
    const no = rebase(origin, eye, REBASE_M, REBASE_GRID_M);
    if (no !== origin) doRebase(no);
    camera.position.set(eye[0] - origin[0], eye[1] - origin[1], eye[2] - origin[2]);
    if (Array.isArray(o.quat)) camera.quaternion.copy(q.set(o.quat[0], o.quat[1], o.quat[2], o.quat[3]));
    let proj = false;
    if (isNum(o.fov) && o.fov !== camera.fov) { camera.fov = o.fov; proj = true; }
    if (isNum(o.aspect) && o.aspect !== camera.aspect) { camera.aspect = o.aspect; proj = true; }
    const near = isNum(o.near) ? o.near : NEAR_M;
    if (near !== camera.near) { camera.near = near; proj = true; }
    if (proj) camera.updateProjectionMatrix();
    if (isNum(o.viewportH)) viewH = o.viewportH;
    sky.follow(camera, eye, dpr);
    const first = !firstDone;
    terrain(eye);
    nearField(eye);
    field3d.setWind(o.wind, o.t); acShadow.update(o.kin, origin);
    thingsLeft = things.build(eye, first ? Infinity : frameBuilds ? 0 : THINGS_MS);
    for (const a of airports) a.grp.visible = Math.hypot(eye[0] - a.x, eye[2] - a.z) < reach + APT_MARGIN_M;
    papi(eye, viewH);
    airfield(eye, viewH);
    lastEye = eye.slice();
    updateMs = performance.now() - u0;
    return true;
  }
  function render(renderer) {
    dpr = renderer.getPixelRatio();
    dotMat.uniforms.dpr.value = dpr; things.setPx(dpr);
    if (lastEye) things.compose(camera, lastEye, origin);   // here: the page shifts the lens after update() (camera.js rig.lens)
    renderer.render(scene, camera);
  }
  function stats() {
    let tris = 0, drawn = 0;
    for (const L of levels.values()) { tris += L.mesh.geometry.index ? L.mesh.geometry.index.count / 3 : 0; drawn += L.sig.split("|").length; }
    for (const a of airports) if (a.grp.visible) tris += a.tris;
    return { leaves: leaves.length, drawn, meshes: levels.size, cached: cache.size, pending: pending + thingsLeft, builds, forced, rebases, origin: origin.slice(), triangles: tris,
      buildMs, time: timeName, papiMode, vis_km: vis_m / 1000, eye: lastEye, airports: airports.map((a) => ({ ident: a.ident, visible: a.grp.visible, rects: a.rects })),
      lamps: { n: nLamps, on: lampsOn, lit: lampLit, seen: { ...lampSeen } },
      scatter: things.stats(), frameBuilds, maxFrameBuilds, frameMerges, mergeMs, updateMs };
  }
  function dispose() {
    for (const g of own.geo) g.dispose();
    for (const m of own.mat) m.dispose();
    for (const t of own.tex) t.dispose();
    own.geo.clear(); own.mat.clear(); own.tex.clear();
    cache.clear(); levels.clear(); placed.clear();
    scene.clear();
  }
  return {
    scene, camera, update, render, setTime, setVisibility, stats, dispose,
    get origin() { return origin.slice(); },
    toScene(p, v = new THREE.Vector3()) { return v.set(p[0] - origin[0], p[1] - origin[1], p[2] - origin[2]); },
    place(obj, p) { if (!obj.parent) scene.add(obj); placed.set(obj, p.slice()); setAt(obj, p); return obj; },
    unplace(obj) { placed.delete(obj); if (obj.parent === scene) scene.remove(obj); },
    papi: () => papiNow.map((l) => ({ ...l })),
    papiSpread: () => spreadNow.map((s) => ({ ...s })),
    sites,
    height: hAt,
    elevFt: (x, z) => hAt(x, z) / FT,
  };
}

// the world, then the cockpit scene over it: one canvas, two depth ranges. Returns the two passes' draw calls and triangles.
export function renderLayered(renderer, world, scene, camera) {
  const ac = renderer.autoClear;
  renderer.autoClear = true;
  world.render(renderer);
  const a = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
  renderer.autoClear = false;
  renderer.clearDepth();
  const bg = scene.background;
  scene.background = null;
  renderer.render(scene, camera);
  scene.background = bg;
  renderer.autoClear = ac;
  return { calls: a.calls + renderer.info.render.calls, triangles: a.triangles + renderer.info.render.triangles, world: a };
}
