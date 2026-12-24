// The aircraft seen from outside (Phase 5, W8; docs/flight-contract.md «Phase 5, lane 2»; decision ق135): the model of
// site/v2/viewer/model.js (buildC172) without its internal and schematic parts, merged into a few meshes, posed in the world
// frame from the flight model's state through world.js's floating origin. Its moving parts follow the controls the page
// passes (world_ext.extInputs: sys.out, the autopilot's servos, the nose wheel's angle), the propeller turns (a disc above
// ext.prop_disc_rpm), the lamps follow the light switches (nav, beacon, strobe, landing, taxi; flashing by ext.*_flash), the
// wheels follow their struts, and a soft shadow lies on the ground under it. three.js WebGLRenderer, no shadow maps (ق134).
//
//   const ext = createExterior({ P, renderer?, quality: "high" | "low" })
//   world.scene.add(ext.group)                  the group lives in world.scene's coordinates (the origin taken off)
//   ext.update({ t, dt, kin, origin, inp, wheels, gnd_h })
//        t       sim time (s; loop / fdm kin.t): the flashes count from it (a slow frame never skips one)
//        kin     fdm.kin() (pos_w, q or R_bn, cg_s, agl_m, gnd.h_m)
//        origin  world.origin (read it after world.update of this frame)
//        inp     world_ext.extInputs(sys.out, loop.servo, { nose_deg: fdm.detail().gear.nose_deg })
//        wheels  [{ id: "nose" | "main_l" | "main_r", comp_m }] (hook.state().wheels or fdm.detail().gear.wheels); none = static
//        gnd_h   ground height under the aircraft (m MSL; default kin.gnd.h_m) for the shadow
//   ext.setTime("day" | "dusk" | "night")     the reflections (an environment from world.js's sky colours) and the glow size
//   ext.setVisible(bool)                       the cockpit view hides it (extcam's showExterior)
//   ext.stats() → { meshes, drawCalls, triangles, lamps, discOn, buildMs }   drawCalls = meshes drawn now (frustum aside)
//   ext.lampWorld() → [{ key, lamp, on, w: [x, y, z] }]   the glow points' world positions and state (tests, pictures)
//   ext.modelToWorld(kin, m) → [x, y, z]       a model point (model.js frame) in the world frame
//   ext.anchor({ node, box?, pick }) → [x, y, z] | null   a point of model.js's named node at rest (model frame, before the merge):
//                                                its vertices inside box [[x0, y0, z0], [x1, y1, z1]], the point of their bounding
//                                                box that pick names (center, top, bottom, front, back, out); null: no such vertex
//                                                (the walk-around's markers and props, sim/walkaround.js POINTS[].at)
//   ext.noseX, ext.group, ext.root, ext.dispose()
//
// Merging: every visible mesh of one rigid piece (the airframe; each aileron, flap, the elevator, its trim tab, the rudder,
// the propeller, the nose wheel with its fork and fairing, each main wheel with its fairing) becomes ONE mesh with the
// colour, roughness and metalness per vertex (one MeshStandardMaterial with a two-number attribute), plus the glass, the
// lamps (unlit, colour per vertex), the glow points, the disc and the shadow: 17 meshes; 16 or 17 draw calls at a time (the
// blades or the disc; the shadow near the ground only), 19 165 triangles (measured in the scratch harness, decision ق135).
import * as THREE from "three";
import { buildC172 } from "../viewer/model.js";
import { TIMES } from "./world.js";
import { modelToWorld, poseElements, surfaceAngles, propStep, propDisc, lampStates, lampColours, lampOn, LAMPS, LAMP_OF, discPixels, blobPixels, blobAlpha } from "./world_ext.js";

const D2R = Math.PI / 180;
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
// UI constants: the glow sprites' sizes (CSS px at full brightness), how big they get by the time of day, the reflections'
// strength, the shadow's size against the model's outline and its lift above the ground (no z-fight with the paint)
const GLOW_PX = { nav_l: 12, nav_r: 12, tail: 10, strobe: 44, beacon: 26, land: 34, taxi: 24 };
const GLOW_K = { day: 0.7, dusk: 1.3, night: 1.8 };
const ENV_K = { day: 0.5, dusk: 0.45, night: 0.3 };
// the paint a little darker in full sun (the world has no tone mapping: white paint would clip), the unlit disc dimmed with
// the light of the time of day
const ALBEDO_K = { day: 0.85, dusk: 1, night: 1 };
const DISC_K = { day: 1, dusk: 0.55, night: 0.12 };
const BLOB_SIZE = 0.92, BLOB_LIFT_M = 0.04;
const GLOW_LIFT_M = 0.4;   // UI: the glow sprites' depth lift toward the eye
// the pieces that move, and how: the axis of the pivot, or a wheel (steer about y, slide along y)
const BONES = ["ail_l", "ail_r", "flap_l", "flap_r", "elev", "tab", "rud", "prop", "nose", "main_l", "main_r"];

export function createExterior(opts = {}) {
  const { P } = opts;
  if (!P || typeof P.v !== "function") throw new Error("exterior: createExterior({ P }) needs sim/params.js");
  const quality = opts.quality === "low" ? "low" : "high";
  const t0 = performance.now();
  const B = buildC172({ detail: false });   // without the small teaching parts
  const src = B.root;
  src.updateMatrixWorld(true);
  const noseX = B.groups.prop.position.x + P.v("prop.plane_x");
  const own = { geo: new Set(), mat: new Set(), tex: new Set() };
  const G = (g) => (own.geo.add(g), g), M = (m) => (own.mat.add(m), m);

  // ---- which meshes show: not schematic, not internal unless seen through the windows (the seats, the control wheels)
  const shown = (o) => {
    if (!o.visible) return false;
    for (let p = o; p && p !== src; p = p.parent) {
      if (p.visible === false) return false;
      const u = p.userData || {};
      if (u.part_id && (u.schematic || (u.internal && (!u.seen || quality === "low")))) return false;
    }
    return true;
  };
  // ---- the rigid pieces and their rest frames (model frame)
  const nx = noseX - P.v("gear.nose_x"), mxx = nx - P.v("gear.wheelbase"), mz = P.v("gear.track") / 2;
  const rN = P.v("tire.nose_diameter") / 2, rM = P.v("tire.main_diameter") / 2;
  const findName = (n) => { let f = null; src.traverse((o) => { if (!f && o.name === n) f = o; }); if (!f) throw new Error("exterior: model.js has no " + n); return f; };
  const rest = {
    ail_l: findName("aileron_l").matrixWorld.clone(), ail_r: findName("aileron_r").matrixWorld.clone(),
    flap_l: findName("wing_flaps_l").matrixWorld.clone(), flap_r: findName("wing_flaps_r").matrixWorld.clone(),
    elev: B.parts.elevator.matrixWorld.clone(), rud: B.parts.rudder.matrixWorld.clone(), prop: B.groups.prop.matrixWorld.clone(),
    nose: new THREE.Matrix4().makeTranslation(nx, rN, 0), main_l: new THREE.Matrix4().makeTranslation(mxx, rM, -mz), main_r: new THREE.Matrix4().makeTranslation(mxx, rM, mz),
  };
  // the trim tab has no pivot of its own in the model: its hinge is its leading edge (the largest x), across (z)
  {
    const bb = new THREE.Box3().setFromObject(B.parts.elevator_trim_tab);
    const hinge = new THREE.Vector3(bb.max.x, (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2);
    rest.tab = new THREE.Matrix4().copy(rest.elev).invert().multiply(new THREE.Matrix4().makeTranslation(hinge.x, hinge.y, hinge.z));   // in the elevator's frame
  }
  const restRoot = { ...rest, tab: rest.elev.clone().multiply(rest.tab) };
  const inv = {}; for (const k of BONES) inv[k] = restRoot[k].clone().invert();
  inv.static = new THREE.Matrix4();

  // which piece a mesh belongs to: its nearest named ancestor decides (the spinner is round: it stays with the airframe)
  const PIECE = { aileron_l: "ail_l", aileron_r: "ail_r", wing_flaps_l: "flap_l", wing_flaps_r: "flap_r", elevator_trim_tab: "tab", elevator: "elev", rudder: "rud", spinner: "static", propeller: "prop", nose_wheel_tire: "nose", nose_gear_fork: "nose", main_wheel_tire: "mains", wheel_fairing: "pants" };
  const pieceOf = (o) => { for (let p = o; p && p !== src; p = p.parent) if (Object.prototype.hasOwnProperty.call(PIECE, p.name)) return PIECE[p.name]; return "static"; };
  const LAMP_MESH = { nav_light_l: "nav_l", nav_light_r: "nav_r", tail_light: "tail", strobes: "strobe", beacon: "beacon", landing_lights: "land" };
  const landY = P.v("light.landing_y");

  // ---- gather the triangles
  const acc = {}; for (const k of ["static", ...BONES]) acc[k] = { p: [], n: [], c: [], r: [] };
  const glass = { p: [], n: [] }, lamp = { p: [], n: [], i: [] }, lampBox = {};
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], nn = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const nmat = new THREE.Matrix3(), bmat = new THREE.Matrix3();
  const colour = new THREE.Color();
  let srcMeshes = 0;
  src.traverse((o) => {
    if (!o.isMesh || !shown(o)) return;
    srcMeshes++;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material, g = o.geometry, pos = g.attributes.position, nor = g.attributes.normal, idx = g.index;
    if (!pos) return;
    const lampKey = LAMP_MESH[o.name] || null, isGlass = !lampKey && !!mat.transparent, piece = pieceOf(o);
    nmat.getNormalMatrix(o.matrixWorld);
    colour.copy(mat.color || colour.set(1, 1, 1));
    if (mat.emissive && mat.emissiveIntensity > 0) colour.r += mat.emissive.r * mat.emissiveIntensity * 0.3, colour.g += mat.emissive.g * mat.emissiveIntensity * 0.3, colour.b += mat.emissive.b * mat.emissiveIntensity * 0.3;
    const rough = isNum(mat.roughness) ? mat.roughness : 0.6, metal = isNum(mat.metalness) ? mat.metalness : 0;
    const count = idx ? idx.count : pos.count;
    for (let t = 0; t + 2 < count; t += 3) {
      for (let k = 0; k < 3; k++) {
        const i = idx ? idx.getX(t + k) : t + k;
        v[k].fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        if (nor) nn[k].fromBufferAttribute(nor, i).applyMatrix3(nmat).normalize(); else nn[k].set(0, 1, 0);
      }
      const cx = (v[0].x + v[1].x + v[2].x) / 3, cz = (v[0].z + v[1].z + v[2].z) / 3;
      if (lampKey) {
        // the two landing-light lamps are one mesh: the nearer to each row of light.landing_y (landing, then taxi)
        let key = lampKey, box = lampKey;
        if (lampKey === "land") { key = Math.abs(Math.abs(cz) - landY[0]) <= Math.abs(Math.abs(cz) - landY[1]) ? "land" : "taxi"; box = key; }
        if (lampKey === "strobe") box = cz < 0 ? "strobe_l" : "strobe_r";
        const li = LAMPS.indexOf(key);
        for (let k = 0; k < 3; k++) { lamp.p.push(v[k].x, v[k].y, v[k].z); lamp.n.push(nn[k].x, nn[k].y, nn[k].z); lamp.i.push(li); }
        const bx = (lampBox[box] = lampBox[box] || { key: box, lamp: key, box: new THREE.Box3() });
        for (let k = 0; k < 3; k++) bx.box.expandByPoint(v[k]);
        continue;
      }
      if (isGlass) { for (let k = 0; k < 3; k++) { glass.p.push(v[k].x, v[k].y, v[k].z); glass.n.push(nn[k].x, nn[k].y, nn[k].z); } continue; }
      let to = piece;
      if (piece === "mains") to = cz < 0 ? "main_l" : "main_r";
      else if (piece === "pants") to = cx > (nx + mxx) / 2 ? "nose" : cz < 0 ? "main_l" : "main_r";
      const a = acc[to], im = inv[to];
      bmat.setFromMatrix4(im);
      for (let k = 0; k < 3; k++) {
        const p = v[k].clone().applyMatrix4(im), q = nn[k].clone().applyMatrix3(bmat).normalize();
        a.p.push(p.x, p.y, p.z); a.n.push(q.x, q.y, q.z); a.c.push(colour.r, colour.g, colour.b); a.r.push(rough, metal);
      }
    }
  });

  // ---- materials: one lit material for every opaque piece (roughness and metalness per vertex), the glass, the lamps
  const solid = M(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, name: "ext-solid" }));
  solid.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 rm;\nvarying vec2 vRM;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRM = rm;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vRM;")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor *= vRM.x;")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor *= vRM.y;");
  };
  solid.customProgramCacheKey = () => "birjis-ext-solid";
  const glassMat = M(new THREE.MeshStandardMaterial({ color: 0x223040, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.38, depthWrite: false, name: "ext-glass" }));
  const lampMat = M(new THREE.MeshBasicMaterial({ vertexColors: true, name: "ext-lamps" }));

  const geom = (a, withC) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(a.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(a.n, 3));
    if (withC) { g.setAttribute("color", new THREE.Float32BufferAttribute(a.c, 3)); g.setAttribute("rm", new THREE.Float32BufferAttribute(a.r, 2)); }
    g.computeBoundingSphere();
    return G(g);
  };
  const group = new THREE.Group(); group.name = "exterior";
  const root = new THREE.Group(); root.name = "exterior-aircraft"; root.matrixAutoUpdate = false;
  group.add(root);
  const meshes = [];
  const mk = (g, m, name, parent) => { const me = new THREE.Mesh(g, m); me.name = name; me.matrixAutoUpdate = false; me.updateMatrix(); parent.add(me); meshes.push(me); return me; };
  mk(geom(acc.static, true), solid, "ext-airframe", root);
  if (glass.p.length) mk(geom(glass, false), glassMat, "ext-glass", root);
  const bone = {};
  for (const k of BONES) {
    const b = new THREE.Group(); b.name = "ext-" + k; b.matrixAutoUpdate = false; b.matrix.copy(rest[k]); bone[k] = b;
    if (k !== "tab") root.add(b);
  }
  bone.elev.add(bone.tab);
  for (const k of BONES) if (acc[k].p.length) mk(geom(acc[k], true), solid, "ext-" + k + "-mesh", bone[k]);

  // ---- the lamps: one unlit mesh, its colours rewritten when a lamp changes; a glow sprite at each lamp
  const lampGeo = geom(lamp, false);
  const lampCol = new THREE.Float32BufferAttribute(new Float32Array(lamp.i.length * 3), 3);
  lampGeo.setAttribute("color", lampCol);
  mk(lampGeo, lampMat, "ext-lamps", root);
  const navS = P.v("ext.nav_sector_deg"), beam = P.v("ext.beam_deg");
  const s55 = Math.sin((navS[0] / 2) * D2R), c55 = Math.cos((navS[0] / 2) * D2R);
  // where each glow shines (model frame) and the cosine of its half-angle (−2: all round)
  const AIM = {
    nav_l: [[c55, 0, -s55], Math.cos((navS[0] / 2) * D2R)], nav_r: [[c55, 0, s55], Math.cos((navS[0] / 2) * D2R)], tail: [[-1, 0, 0], Math.cos((navS[1] / 2) * D2R)],
    strobe_l: [[0, 1, 0], -2], strobe_r: [[0, 1, 0], -2], beacon: [[0, 1, 0], -2], land: [[1, 0, 0], Math.cos(beam[0] * D2R)], taxi: [[1, 0, 0], Math.cos(beam[1] * D2R)],
  };
  const glows = Object.values(lampBox).map((b) => ({ key: b.key, lamp: b.lamp, c: b.box.getCenter(new THREE.Vector3()) }));
  const gN = glows.length;
  const gPos = new Float32Array(gN * 3), gCol = new Float32Array(gN * 3), gSize = new Float32Array(gN), gOn = new Float32Array(gN), gDir = new Float32Array(gN * 3), gCos = new Float32Array(gN);
  glows.forEach((gl, i) => {
    gPos.set([gl.c.x, gl.c.y, gl.c.z], i * 3); gCol.set(lampOn(gl.lamp), i * 3); gSize[i] = GLOW_PX[gl.lamp] || 10;
    const a = AIM[gl.key] || [[0, 1, 0], -2]; gDir.set(a[0], i * 3); gCos[i] = a[1];
  });
  const glowGeo = G(new THREE.BufferGeometry());
  glowGeo.setAttribute("position", new THREE.BufferAttribute(gPos, 3));
  glowGeo.setAttribute("gcol", new THREE.BufferAttribute(gCol, 3));
  glowGeo.setAttribute("gsize", new THREE.BufferAttribute(gSize, 1));
  const gOnAttr = new THREE.BufferAttribute(gOn, 1); glowGeo.setAttribute("gon", gOnAttr);
  glowGeo.setAttribute("gdir", new THREE.BufferAttribute(gDir, 3));
  glowGeo.setAttribute("gcos", new THREE.BufferAttribute(gCos, 1));
  glowGeo.computeBoundingSphere();
  const glowMat = M(new THREE.ShaderMaterial({
    name: "ext-glow", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uScale: { value: 1 }, uLift: { value: GLOW_LIFT_M } },
    vertexShader: `attribute vec3 gcol; attribute float gsize; attribute float gon; attribute vec3 gdir; attribute float gcos;
uniform float uScale; uniform float uLift; varying vec3 vCol; varying float vOn;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 d = normalize(normalMatrix * gdir), toCam = normalize(-mv.xyz);
  // the sprite drawn a little toward the eye, so the skin round the lamp does not cut its halo (it still hides behind the
  // airframe farther than that)
  mv.xyz += toCam * min(uLift, 0.5 * length(mv.xyz));
  gl_Position = projectionMatrix * mv;
  float f = gcos < -1.5 ? 1.0 : smoothstep(gcos - 0.12, gcos + 0.12, dot(d, toCam));
  vOn = gon * f; vCol = gcol;
  gl_PointSize = gsize * uScale * vOn;
}`,
    fragmentShader: `varying vec3 vCol; varying float vOn;
void main() {
  vec2 d = gl_PointCoord * 2.0 - 1.0; float r2 = dot(d, d);
  if (r2 > 1.0 || vOn <= 0.0) discard;
  float a = exp(-r2 * 4.0) * vOn;
  gl_FragColor = vec4(vCol * a, a);
}`,
  }));
  const glowPts = new THREE.Points(glowGeo, glowMat); glowPts.name = "ext-glows"; glowPts.matrixAutoUpdate = false; glowPts.renderOrder = 5;
  root.add(glowPts); meshes.push(glowPts);

  // ---- the propeller disc (a still disc in the blades' plane) and the shadow on the ground
  const PR = P.v("prop.diameter") / 2;
  const discTex = new THREE.DataTexture(discPixels(128), 128, 128, THREE.RGBAFormat); discTex.colorSpace = THREE.SRGBColorSpace; discTex.magFilter = THREE.LinearFilter; discTex.minFilter = THREE.LinearMipmapLinearFilter; discTex.generateMipmaps = true; discTex.needsUpdate = true; own.tex.add(discTex);
  const discMat = M(new THREE.MeshBasicMaterial({ map: discTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, name: "ext-disc" }));
  const disc = mk(G(new THREE.CircleGeometry(PR, 48).rotateY(Math.PI / 2)), discMat, "ext-prop-disc", root);
  disc.matrix.copy(rest.prop); disc.visible = false;
  const bb = new THREE.Box3(); for (const k of ["static", "ail_l", "ail_r"]) { const a = acc[k].p; for (let i = 0; i < a.length; i += 3) { const p = new THREE.Vector3(a[i], a[i + 1], a[i + 2]).applyMatrix4(restRoot[k] || inv.static); bb.expandByPoint(p); } }
  const outline = { cx: (bb.min.x + bb.max.x) / 2, len: bb.max.x - bb.min.x, span: bb.max.z - bb.min.z };
  const blobTex = new THREE.DataTexture(blobPixels(64), 64, 64, THREE.RGBAFormat); blobTex.magFilter = THREE.LinearFilter; blobTex.minFilter = THREE.LinearFilter; blobTex.needsUpdate = true; own.tex.add(blobTex);
  const blobMat = M(new THREE.MeshBasicMaterial({ map: blobTex, color: 0x000000, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, name: "ext-shadow" }));
  const blob = new THREE.Mesh(G(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), blobMat); blob.name = "ext-shadow"; blob.matrixAutoUpdate = false; blob.renderOrder = 1;
  group.add(blob); meshes.push(blob);

  // ---- reflections: a small environment made from the world's sky colours (metal would be black without one)
  let envRT = null, time = "day";
  function makeEnv(name) {
    if (!opts.renderer || quality === "low") return;
    const T = TIMES[name] || TIMES.day, zen = new THREE.Color(T.zenith), hor = new THREE.Color(T.horizon), gnd = new THREE.Color(T.hemi[1]);
    const sg = new THREE.SphereGeometry(10, 32, 16), cols = [], pa = sg.attributes.position, c = new THREE.Color();
    for (let i = 0; i < pa.count; i++) { const y = pa.getY(i) / 10; if (y >= 0) c.copy(hor).lerp(zen, Math.pow(y, 0.6)); else c.copy(hor).lerp(gnd, Math.min(1, -y * 6)); cols.push(c.r, c.g, c.b); }
    sg.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    const sm = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }), sc = new THREE.Scene(); sc.add(new THREE.Mesh(sg, sm));
    const pm = new THREE.PMREMGenerator(opts.renderer);
    const rt = pm.fromScene(sc, 0.04);
    pm.dispose(); sg.dispose(); sm.dispose();
    if (envRT) envRT.dispose();
    envRT = rt;
    solid.envMap = glassMat.envMap = rt.texture; solid.envMapIntensity = ENV_K[name] || ENV_K.day; glassMat.envMapIntensity = 1;
    solid.needsUpdate = glassMat.needsUpdate = true;
  }
  function setTime(name) {
    time = TIMES[name] ? name : "day";
    glowMat.uniforms.uScale.value = (GLOW_K[time] || 1) * (opts.renderer ? opts.renderer.getPixelRatio() : 1);
    solid.color.setScalar(ALBEDO_K[time] || 1); discMat.color.setScalar(DISC_K[time] || 1);
    makeEnv(time);
  }
  setTime(opts.time || "day");

  // ---- state
  let propAngle = 0, discOn = false, lastT = null, lampKey = "";
  const tmpM = new THREE.Matrix4(), tmpR = new THREE.Matrix4();
  const turn = (k, axis, ang) => {
    const b = bone[k];
    if (axis === "x") tmpR.makeRotationX(ang); else if (axis === "y") tmpR.makeRotationY(ang); else tmpR.makeRotationZ(ang);
    b.matrix.multiplyMatrices(rest[k], tmpR);
  };
  const wheel = (k, steer, comp) => {
    const e = rest[k].elements;
    tmpR.makeRotationY(-steer);
    bone[k].matrix.makeTranslation(e[12], e[13] + comp, e[14]).multiply(tmpR);
  };
  const ext = P.v("gear.strut_ext_m"), stroke = P.v("gear.strut_stroke_m");
  function setLamps(st) {
    const key = LAMPS.map((k) => (st[LAMP_OF[k]] ? 1 : 0)).join("");
    if (key === lampKey) return;
    lampKey = key;
    const cols = lampColours(st), arr = lampCol.array;
    for (let i = 0; i < lamp.i.length; i++) { const li = lamp.i[i]; arr[i * 3] = cols[li * 3]; arr[i * 3 + 1] = cols[li * 3 + 1]; arr[i * 3 + 2] = cols[li * 3 + 2]; }
    lampCol.needsUpdate = true;
    glows.forEach((gl, i) => { gOn[i] = st[LAMP_OF[gl.lamp]] ? 1 : 0; });
    gOnAttr.needsUpdate = true;
  }
  setLamps({});

  function update(o = {}) {
    const dt = isNum(o.dt) ? Math.max(0, o.dt) : 0, inp = o.inp || {}, kin = o.kin, origin = o.origin || [0, 0, 0];
    if (kin) { root.matrix.fromArray(poseElements(P, kin, noseX, origin)); root.matrixWorldNeedsUpdate = true; }
    const a = surfaceAngles(P, inp);
    turn("ail_l", "z", a.ailL); turn("ail_r", "z", a.ailR); turn("flap_l", "z", a.flap); turn("flap_r", "z", a.flap);
    turn("elev", "z", a.elev); turn("tab", "z", a.tab); turn("rud", "y", a.rud);
    propAngle = propStep(propAngle, inp.rpm, dt); discOn = propDisc(P, inp.rpm, discOn);
    turn("prop", "x", propAngle); bone.prop.visible = !discOn; disc.visible = discOn;
    const comp = { nose: 0, main_l: 0, main_r: 0 };
    for (const w of o.wheels || []) if (w && w.id in comp && isNum(w.comp_m)) { const s = w.id === "nose" ? 0 : 1; comp[w.id] = Math.min(stroke[s], Math.max(-ext[s], w.comp_m)); }
    wheel("nose", a.steer, comp.nose); wheel("main_l", 0, comp.main_l); wheel("main_r", 0, comp.main_r);
    const t1 = isNum(o.t) ? o.t : (lastT == null ? 0 : lastT + dt);
    setLamps(lampStates(P, inp.lights || {}, lastT == null ? t1 - Math.max(dt, 1e-3) : lastT, t1));
    lastT = t1;
    // the shadow: under the model's outline centre, flat on the ground, along the heading; fades out with the height
    if (kin) {
      const gh = isNum(o.gnd_h) ? o.gnd_h : kin.gnd && isNum(kin.gnd.h_m) ? kin.gnd.h_m : null;
      const al = gh == null ? 0 : blobAlpha(isNum(kin.agl_m) ? kin.agl_m : 0, outline.span);
      blob.visible = al > 0.003; blobMat.opacity = al;
      if (blob.visible) {
        const { A, b } = modelToWorld(P, kin, noseX), c = [A[0][0] * outline.cx + b[0], 0, A[2][0] * outline.cx + b[2]];
        const hdg = Math.atan2(A[0][0], -A[2][0]);   // the model's +x (forward) on the ground
        tmpM.makeRotationY(-hdg).scale(new THREE.Vector3(outline.span * BLOB_SIZE, 1, outline.len * BLOB_SIZE)).setPosition(c[0] - origin[0], gh + BLOB_LIFT_M - origin[1], c[2] - origin[2]);
        blob.matrix.copy(tmpM); blob.matrixWorldNeedsUpdate = true;
      }
    }
    group.updateMatrixWorld(true);
  }

  function stats() {
    let drawn = 0, tris = 0;
    group.traverseVisible((m) => { if (m.isMesh || m.isPoints) { drawn++; tris += m.isPoints ? 0 : m.geometry.attributes.position.count / 3; } });
    return { meshes: meshes.length, drawCalls: drawn, triangles: tris, lamps: glows.length, discOn, srcMeshes, buildMs };
  }
  function lampWorld() {
    group.updateMatrixWorld(true);
    return glows.map((gl, i) => { const w = gl.c.clone().applyMatrix4(root.matrixWorld); return { key: gl.key, lamp: gl.lamp, on: gOn[i] > 0, w: [w.x, w.y, w.z] }; });
  }
  // ---- a named node's point at rest (the walk-around): read from model.js's own meshes, kept until dispose
  const anchors = new Map();
  function anchor(at) {
    if (!at || typeof at.node !== "string") throw new Error("exterior: anchor({ node, box?, pick })");
    const key = JSON.stringify([at.node, at.box || null, at.pick || "center"]);
    if (anchors.has(key)) { const a = anchors.get(key); return a && a.slice(); }
    let node = null; src.traverse((o) => { if (!node && o.name === at.node) node = o; });
    const box = new THREE.Box3(), q = new THREE.Vector3(), B0 = Array.isArray(at.box) ? at.box : null;
    if (node) node.traverse((m) => {
      if (!m.isMesh || !m.geometry || !m.geometry.attributes.position) return;
      const pa = m.geometry.attributes.position;
      for (let i = 0; i < pa.count; i++) {
        q.fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld);
        if (B0 && (q.x < B0[0][0] || q.y < B0[0][1] || q.z < B0[0][2] || q.x > B0[1][0] || q.y > B0[1][1] || q.z > B0[1][2])) continue;
        box.expandByPoint(q);
      }
    });
    let out = null;
    if (!box.isEmpty()) {
      const c = box.getCenter(new THREE.Vector3()), k = at.pick || "center";
      if (k === "top") c.y = box.max.y; else if (k === "bottom") c.y = box.min.y; else if (k === "front") c.x = box.max.x; else if (k === "back") c.x = box.min.x;
      else if (k === "out") c.z = Math.abs(box.max.z) >= Math.abs(box.min.z) ? box.max.z : box.min.z;
      out = [c.x, c.y, c.z];
    }
    anchors.set(key, out);
    return out && out.slice();
  }
  const buildMs = performance.now() - t0;
  return {
    group, root, noseX, outline,
    update, setTime, stats, lampWorld, anchor,
    setVisible(b) { group.visible = !!b; },
    get visible() { return group.visible; },
    get time() { return time; },
    modelToWorld(kin, m) { const { A, b } = modelToWorld(P, kin, noseX); return [0, 1, 2].map((i) => A[i][0] * m[0] + A[i][1] * m[1] + A[i][2] * m[2] + b[i]); },
    dispose() {
      if (group.parent) group.parent.remove(group);
      for (const g of own.geo) g.dispose(); for (const m of own.mat) m.dispose(); for (const t of own.tex) t.dispose();
      if (envRT) envRT.dispose();
      B.root.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
      for (const m of Object.values(B.materials)) m.dispose();
    },
  };
}
