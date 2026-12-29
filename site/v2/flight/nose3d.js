// The aircraft itself as the pilot sees it from the seat: the cowling over the glareshield, the propeller, the high wing from below
// with its flaps and ailerons, the struts, the main wheels with their legs. The shapes, stripes and colours are the site's own 3D
// model's (nose_data.js, cut out of site/v2/viewer/model.js by tools/flight/mk_nose.mjs, so every view of the site shows the same
// aircraft); nothing is built at run time. Drawn with the cockpit, not with the world: the world's camera starts a metre away.
//   const nose = createNose({ P, quality: "high" | "low", reducedMotion, time })
//   scene.add(nose.group)                    in the cockpit frame (x right, y up from the floor, z towards the pilot, metres)
//   nose.update({ dt, kin, out, servo }) → true when what is drawn changed (a held view sleeps while nothing does)
//        kin    the drawn state (fdm.kin(), blended): the sun and the ground turn round the aircraft with its attitude
//        out    sys.out: eng.rpm, flaps_deg, ctl.aileron; servo: the autopilot's (loop.servo)
//   nose.setTime("day" | "dusk" | "night")   world.js TIMES: the same sun, sky and ground light as the outside
//   nose.setQuality(q), nose.stats() → { drawCalls, triangles, disc, angle }, nose.dispose()
// Two draw calls: one lit mesh (the moving pieces turn in the vertex shader) and the propeller's blur.
import * as THREE from "three";
import { NOSE } from "./nose_data.js";
import { TIMES } from "./world.js";
import { cockpitAxesToWorld } from "./world_frame.js";
import { surfaceAngles } from "./world_ext.js";
import { propLook, propTurn, shadeStep, SHADE } from "./nose_prop.js";

const D2R = Math.PI / 180;
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const LEFT = { ail_r: "ail_l", flap_r: "flap_l" };   // the piece a mirrored triangle belongs to

// nose_data.js → { pos, nor, air, look, bone, index }: look = colour (linear r, g, b), rough, metal
export function unpack(N = NOSE) {
  const raw = typeof atob === "function" ? Uint8Array.from(atob(N.data), (c) => c.charCodeAt(0)) : Uint8Array.from(Buffer.from(N.data, "base64"));
  let at = 0;
  const next = () => { let v = 0, m = 1, b; do { b = raw[at++]; v += (b & 127) * m; m *= 128; } while (b & 128); return v & 1 ? -(v + 1) / 2 : v / 2; };
  const sums = (n) => { const o = new Float64Array(n); let s = 0; for (let i = 0; i < n; i++) o[i] = s += next(); return o; };
  const n = N.verts, X = sums(n), Y = sums(n), Z = sums(n), A = sums(n), B = sums(n), air = sums(n), idx = new Uint16Array(N.tris * 3);
  for (let i = 0, hi = 0; i < idx.length; i++) { const k = hi - next(); idx[i] = k; if (k === hi) hi++; }
  const two = N.runs.reduce((s, r) => s + r[3] * r[2], 0), corners = (N.tris + two) * 3, index = new Uint16Array(corners);
  const out = { pos: [], nor: [], air: [], look: [], bone: [], index };
  const c = new THREE.Color(), looks = N.paint.map((p) => { if (!p) return null; c.setHex(p[1]); return [c.r, c.g, c.b, p[2], p[3]]; });
  const slot = [new Map(), new Map()];   // a vertex of the file → its place in the arrays, on its own side and mirrored
  const add = (i, run, m) => {
    const S = slot[m], k = S.get(i); if (k !== undefined) return k;
    const s = m ? -1 : 1, a = A[i] / 31.5 - 1, b = B[i] / 31.5 - 1; let x = a, y = b; const z = 1 - Math.abs(a) - Math.abs(b);
    if (z < 0) { x = (1 - Math.abs(b)) * (a < 0 ? -1 : 1); y = (1 - Math.abs(a)) * (b < 0 ? -1 : 1); }
    const l = Math.hypot(x, y, z), bone = N.bones[run[0]], at2 = out.air.length;
    out.pos.push(s * X[i] * N.step, Y[i] * N.step, Z[i] * N.step); out.nor.push(s * x / l, y / l, z / l); out.air.push(air[i] / 16);
    out.look.push(...looks[run[1]]); out.bone.push(m ? N.bones.indexOf(LEFT[bone] || bone) : run[0]);
    S.set(i, at2); return at2;
  };
  let w = 0, t = 0;
  for (const run of N.runs) {
    for (let k = 0; k < run[3]; k++) for (let j = 0; j < 3; j++) index[w++] = add(idx[(t + k) * 3 + j], run, 0);
    if (run[2]) for (let k = 0; k < run[3]; k++) for (const j of [0, 2, 1]) index[w++] = add(idx[(t + k) * 3 + j], run, 1);
    t += run[3];
  }
  return out;
}

const VERT = /* glsl */`
attribute float air; attribute vec3 tint; attribute vec2 rm; attribute float bone;
uniform mat4 uBone[6]; uniform mat3 uTurn;
varying vec3 vN, vC, vP, vE; varying vec3 vL;
void main() {
  mat4 b = uBone[int(bone + 0.5)];
  vec4 p = b * vec4(position, 1.0);
  vP = p.xyz; vC = tint; vL = vec3(air, rm);
  vN = uTurn * (mat3(b) * normal);
  vE = uTurn * (p.xyz - cameraPosition);
  gl_Position = projectionMatrix * viewMatrix * p;
}`;
// the light of the outside on it: the sun, the sky from above, the lit ground from below (less where little open air is), the wing's own
// shadow, and on glossy paint and metal the sky's and the ground's reflection
const FRAG = /* glsl */`
#include <common>
#define EXPOSE 0.74
#define KNEE 0.45
uniform vec3 uSun, uSunC, uZen, uHor, uSky, uGnd, uSunCk; uniform vec4 uWing;
uniform mat3 uBack;
varying vec3 vN, vC, vP, vE; varying vec3 vL;
// 1 where the way from here along d (cockpit axes) is open, 0 where the wing stands in it: its underside is a flat piece at height uWing.x, from uWing.y to
// uWing.z along the aircraft, uWing.w to each side
float open(vec3 d, float soft) {
  if (d.y < 0.02) return 1.0;
  float s = (uWing.x - vP.y) / d.y, e = 0.004 + soft * s; vec2 q = vP.xz + d.xz * s;
  return 1.0 - smoothstep(-0.02, 0.02, s) * smoothstep(-e, e, q.y - uWing.y) * smoothstep(-e, e, uWing.z - q.y) * smoothstep(-e, e, uWing.w - abs(q.x));
}
void main() {
  vec3 n = normalize(vN), v = normalize(vE);
  float air = vL.x, metal = vL.z, rough = max(vL.y, 0.6 * metal), nv = max(-dot(n, v), 0.0);
  float sh = open(uSunCk, 0.012);
  float nl = max(dot(n, uSun), 0.0) * sh;
  vec3 amb = mix(uGnd, uSky, 0.5 * n.y + 0.5) * air;
  vec3 dif = vC * (1.0 - metal) * (uSunC * nl + amb) * RECIPROCAL_PI;
  vec3 r = reflect(v, n);
  vec3 under = uGnd * 0.24, env = r.y > 0.0 ? mix(uHor, uZen, pow(r.y, 0.45)) : mix(uHor, uGnd * RECIPROCAL_PI, min(1.0, -r.y * 6.0));
#ifdef HIGH
  env = mix(under, env, open(uBack * r, 0.3 * rough + 0.02));   // what lies under the wing mirrors the wing, not the sky
#endif
  env = mix(env, (uSky + uGnd) * 0.5 * RECIPROCAL_PI, min(1.0, 1.5 * rough));
  vec3 f0 = mix(vec3(0.04), vC, metal);
  float gloss = 1.0 - rough;
  vec3 f = f0 + (max(vec3(gloss), f0) - f0) * pow(1.0 - nv, 5.0);
#ifdef HIGH
  vec3 h = normalize(uSun - v); float e = 2.0 / pow(max(rough, 0.08), 4.0);
  float glint = min(pow(max(dot(n, h), 0.0), e) * (e + 2.0) * 0.04, 6.0) * nl;
#else
  float glint = 0.0;
#endif
  vec3 c = dif + f * (env * mix(1.0, 0.6, rough) * (0.35 + 0.65 * air) + uSunC * glint);
  // the world has no tone mapping, and white paint in the sun is brighter than a screen's white: a little less light, and the brightest part bent over
  c *= EXPOSE; vec3 over = max(c - KNEE, 0.0) / (1.0 - KNEE);
  c = min(c, vec3(KNEE)) + (1.0 - KNEE) * (1.0 - exp(-over));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

const DISC_V = /* glsl */`
varying vec2 vQ;
void main() { vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// the blur of two blades: at each place the share of the eye's memory (uSmear, the angle a blade turns in it) in which a blade was there. With uSmear
// = half a turn it is the same all round: a still, even haze
const DISC_F = /* glsl */`
#include <common>
uniform float uAng, uSmear, uGain, uR, uChord; uniform vec2 uShade; uniform vec3 uCol, uTip, uLit; uniform vec2 uSheen;
varying vec2 vQ;
void main() {
  float r = length(vQ), k = r / uR;
  if (k > 1.0 || k < 0.09) discard;
  float w = uChord * (0.6 + 0.4 * smoothstep(0.1, 0.45, k)) * (1.0 - 0.62 * smoothstep(0.62, 1.0, k)) * mix(0.68, 0.97, smoothstep(0.1, 0.85, k)) * 0.5 / r;
  float d = mod(atan(vQ.y, vQ.x) - uAng, PI);   // how long ago, in angle, a blade was here
  float cov = 0.0;
  for (int i = -1; i <= 1; i++) { float x = d + float(i) * PI; cov += max(0.0, min(x + w, uSmear) - max(x - w, 0.0)); }
  cov = min(cov / uSmear, 1.0);
  float edge = 1.0 - smoothstep(0.985, 1.0, k);
  float tip = smoothstep(0.93, 0.95, k);
  cov *= 1.0 + uShade.y * cos(2.0 * (atan(vQ.y, vQ.x) - uShade.x)) + 0.35 * tip * step(3.14, uSmear);   // the slow shades, and the ring the painted tips leave
  float s = uSheen.x == 0.0 && uSheen.y == 0.0 ? 0.0 : abs(dot(vQ / r, uSheen)); s *= s; s *= s; s *= s;
  vec3 c = mix(uCol, uTip, tip) + uLit * s * 0.4 * (1.0 - tip);
  gl_FragColor = vec4(c, min(1.0, cov * mix(1.0, uGain, clamp(uSmear, 0.0, 1.0))) * edge);
  #include <colorspace_fragment>
}`;

export function createNose(opts = {}) {
  const { P } = opts;
  if (!P || typeof P.v !== "function") throw new Error("nose3d: createNose({ P }) needs sim/params.js");
  const group = new THREE.Group(); group.name = "own-aircraft";
  const D = unpack(), n = D.air.length, g = new THREE.BufferGeometry();
  const col = new Float32Array(n * 3), rm = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { col.set(D.look.slice(i * 5, i * 5 + 3), i * 3); rm.set(D.look.slice(i * 5 + 3, i * 5 + 5), i * 2); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(D.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(D.nor, 3));
  g.setAttribute("tint", new THREE.BufferAttribute(col, 3)); g.setAttribute("rm", new THREE.BufferAttribute(rm, 2));
  g.setAttribute("air", new THREE.Float32BufferAttribute(D.air, 1)); g.setAttribute("bone", new THREE.Float32BufferAttribute(D.bone, 1));
  g.setIndex(new THREE.BufferAttribute(D.index, 1)); g.computeBoundingSphere();
  // ---- the moving pieces: each turns about its hinge (a point and an axis at rest)
  const bones = NOSE.bones.map(() => new THREE.Matrix4()), hinge = NOSE.bones.map((k) => { const h = NOSE.hinge[k]; return h && { p: new THREE.Vector3(h[0], h[1], h[2]), a: new THREE.Vector3(h[3], h[4], h[5]).normalize() }; });
  const off = new THREE.Vector3(), at = new Float64Array(NOSE.bones.length);
  const BI = Object.fromEntries(NOSE.bones.map((k, i) => [k, i]));
  function turn(i, ang) { const h = hinge[i], M = bones[i]; at[i] = ang; M.makeRotationAxis(h.a, ang); off.copy(h.p).applyMatrix4(M); M.setPosition(h.p.x - off.x, h.p.y - off.y, h.p.z - off.z); }
  // the wing's shadow is cast by the model's own planform (its underside at mid span, its two edges, its tip)
  const span = P.v("wing.tip_end_y"), floor = P.v("cabin.floor_h"), root = P.v("wing.root_le_x") - P.v("panel.x");
  const v3 = () => ({ value: new THREE.Vector3() }), c3 = () => ({ value: new THREE.Color() });
  const U = { uBone: { value: bones }, uTurn: { value: new THREE.Matrix3() }, uBack: { value: new THREE.Matrix3() }, uSun: v3(), uSunCk: v3(), uSunC: c3(), uZen: c3(), uHor: c3(), uSky: c3(), uGnd: c3(),
    uWing: { value: new THREE.Vector4(P.v("wing.chord_line_h") - floor + 0.03, root + 0.03, root + P.v("wing.chord_root") - 0.02, span) } };
  const mat = new THREE.ShaderMaterial({ name: "own-aircraft", vertexShader: VERT, fragmentShader: FRAG, uniforms: U, defines: opts.quality === "low" ? {} : { HIGH: 1 } });
  const mesh = new THREE.Mesh(g, mat); mesh.name = "own-aircraft-mesh"; mesh.renderOrder = 1; mesh.matrixAutoUpdate = false; group.add(mesh);
  // ---- the propeller's blur, in the blades' plane
  const PR = P.v("prop.diameter") / 2, prop = NOSE.hinge.prop, tint = (k) => new THREE.Color(NOSE.paint.find((p) => p && p[0] === k)[1]);
  const DU = { uAng: { value: 0 }, uSmear: { value: Math.PI }, uGain: { value: 1 }, uR: { value: PR }, uChord: { value: P.v("prop.blade_chord_max") }, uCol: c3(), uTip: c3(), uLit: c3(), uSheen: { value: new THREE.Vector2() }, uShade: { value: new THREE.Vector2() } };
  const dm = new THREE.ShaderMaterial({ name: "own-propeller-blur", vertexShader: DISC_V, fragmentShader: DISC_F, uniforms: DU, transparent: true, depthWrite: false });
  const dg = new THREE.PlaneGeometry(PR * 2, PR * 2), disc = new THREE.Mesh(dg, dm); disc.name = "own-propeller-blur"; disc.position.set(prop[0], prop[1], prop[2]); disc.renderOrder = -1; disc.visible = false; group.add(disc);
  let far = 0, rest = 0;   // how the blades lie at rest
  for (let i = 0; i < n; i++) if (D.bone[i] === BI.prop) { const x = D.pos[i * 3] - prop[0], y = D.pos[i * 3 + 1] - prop[1], l = Math.hypot(x, y); if (l > far) { far = l; rest = Math.atan2(y, x); } }
  const bladeTris = (() => { let c = 0; for (let i = 0; i < D.index.length; i += 3) if (D.bone[D.index[i]] === BI.prop) c++; return c; })();

  // ---- the light of the time of day (world.js), turned into the aircraft's axes each time the attitude changes
  const sunW = new THREE.Vector3(), tmp = new THREE.Color();
  let dirty = true;
  function setTime(name) {
    const T = TIMES[name] || TIMES.day, [sc, si, el, az] = T.sun, [sky, gnd, hi] = T.hemi;
    U.uSunC.value.set(sc).multiplyScalar(si); U.uSky.value.set(sky).multiplyScalar(hi);
    sunW.set(Math.cos(el * D2R) * Math.sin(az * D2R), Math.sin(el * D2R), -Math.cos(el * D2R) * Math.cos(az * D2R));
    U.uSun.value.copy(sunW);
    // the ground under the wing is itself lit by the sun and the sky: that is what lights the wing's underside
    U.uGnd.value.set(gnd).multiply(tmp.copy(U.uSunC.value).multiplyScalar(Math.max(0, sunW.y)).add(U.uSky.value));
    U.uZen.value.set(T.zenith); U.uHor.value.set(T.horizon);
    // the back of the blades faces the cabin: lit by the sky in front of it and the ground, and a little by the sun
    tmp.copy(U.uSky.value).add(U.uGnd.value).multiplyScalar(0.5).add(U.uSunC.value.clone().multiplyScalar(0.25)).multiplyScalar(1 / Math.PI);
    DU.uCol.value.copy(tint("prop")).multiply(tmp); DU.uTip.value.copy(tint("tip")).multiply(tmp); DU.uLit.value.copy(U.uSunC.value).multiplyScalar(0.12);
    dirty = true;
  }

  const R = new Float64Array(9).fill(NaN);
  function light(kin) {
    const M = cockpitAxesToWorld(kin); let moved = false;
    for (let i = 0; i < 9; i++) { const v = M[(i / 3) | 0][i % 3]; if (!(Math.abs(v - R[i]) < 1e-4)) moved = true; }
    if (!moved && !dirty) return false;
    for (let i = 0; i < 9; i++) R[i] = M[(i / 3) | 0][i % 3];
    U.uTurn.value.set(R[0], R[1], R[2], R[3], R[4], R[5], R[6], R[7], R[8]); U.uBack.value.copy(U.uTurn.value).transpose();
    // the sun in the aircraft's axes (the turn back is the transpose)
    const s = U.uSunCk.value.set(R[0] * sunW.x + R[3] * sunW.y + R[6] * sunW.z, R[1] * sunW.x + R[4] * sunW.y + R[7] * sunW.z, R[2] * sunW.x + R[5] * sunW.y + R[8] * sunW.z);
    const l = Math.hypot(s.x, s.y); DU.uSheen.value.set(l > 0.05 ? -s.y / l : 0, l > 0.05 ? s.x / l : 0);   // a turning blade shines where it lies across the sun
    return true;
  }

  // ---- the frame
  const last = { ail: NaN, flap: NaN, rpm: NaN };
  let ang = 0, look = null;
  const still = !!opts.reducedMotion;
  function update({ dt = 0, kin, out, servo } = {}) {
    let changed = dirty;
    if (kin) { if (light(kin)) changed = true; dirty = false; }   // light() still reads the flag: a new sun turns with an aircraft that stands
    const ctl = (out && out.ctl) || {}, ail = num(ctl.aileron) + num(servo && servo.aileron), flap = num(out && out.flaps_deg), rpm = Math.max(0, num(out && out.eng && out.eng.rpm));
    if (!(Math.abs(ail - last.ail) < 0.004) || !(Math.abs(flap - last.flap) < 0.05)) {
      const a = surfaceAngles(P, { aileron: ail, flaps_deg: flap });
      turn(BI.ail_l, a.ailL); turn(BI.ail_r, a.ailR); turn(BI.flap_l, a.flap); turn(BI.flap_r, a.flap);
      last.ail = ail; last.flap = flap; changed = true;
    }
    if (rpm > 0 || !(last.rpm === 0)) {
      ang = propTurn(ang, rpm, dt);
      const p = propLook(rpm, dt, still), even = p.smear >= Math.PI;
      DU.uShade.value.set(-shadeStep(-DU.uShade.value.x, rpm, dt), even && !still ? SHADE : 0);   // turns with the pictures drawn for other reasons
      // an even haze looks the same however fast it turns: only its strength is a reason to draw
      if (!look || p.disc !== look.disc || (!even && dt > 0) || Math.abs(p.gain - look.gain) > 0.01 || Math.abs(p.smear - look.smear) > 0.01) {
        changed = true; look = p;
        disc.visible = p.disc; DU.uAng.value = rest - ang; DU.uSmear.value = p.smear; DU.uGain.value = p.gain;
        // the solid blades are drawn while they stand or turn so slowly that the eye follows them; else they are folded away to a point
        if (p.disc) bones[BI.prop].makeScale(0, 0, 0).setPosition(prop[0], prop[1], prop[2]); else turn(BI.prop, ang);
      }
      last.rpm = rpm;
    }
    return changed;
  }
  function setQuality(q) { const hi = q !== "low"; if (hi === !!mat.defines.HIGH) return; if (hi) mat.defines.HIGH = 1; else delete mat.defines.HIGH; mat.needsUpdate = true; dirty = true; }
  setTime(opts.time || "day");
  update({ dt: 0 });
  return {
    group, update, setTime, setQuality,
    stats: () => ({ drawCalls: disc.visible ? 2 : 1, triangles: D.index.length / 3 + (disc.visible ? 2 : 0), bladeTris, disc: disc.visible, angle: ang, gain: DU.uGain.value, smear: DU.uSmear.value, flap: at[BI.flap_r], ail: at[BI.ail_r] }),
    dispose() { g.dispose(); mat.dispose(); dg.dispose(); dm.dispose(); },
  };
}
