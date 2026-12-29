// What stands on the countryside (phase 2 of the one cockpit, lane R5): the trees, the houses and farms of land.js, drawn with
// instances in a few draw calls, thinned with the distance; their soft shadows on the ground (quality "high"); the lights of the
// villages at dusk and at night. Only a picture: nothing here is an obstacle of the flight model.
//
//   sc = createScatter({ gl, quality, world, height, own })     gl = world_gl.js createWorldGL(); own.geo / own.mat collect
//   sc.group                         added to the world's scene; its positions are relative to an anchor that place() moves
//   sc.build(eye, ms) → left         builds the sections of land.js that came near, for at most ms milliseconds (one at least;
//                                    Infinity: all of them; 0: none, only counts); → how many are still to build
//   sc.compose(camera, eye, origin)  picks what the camera can see and fills the buffers when that changed (before the render)
//   sc.setTime(name, T), sc.stats()
import * as THREE from "three";
import { sectionThings, sectionsNear, siteFilter, villageAt, toWorld, h32, b8, STRIDE, LAND } from "./land.js";
import { hexLinear } from "./world_geom.js";

// UI constants by quality: all of a section's trees nearer than r0 (m), thinning to none at r1; the finer tree nearer than fine;
// houses to house; shadows to shade; the most of each drawn at once
const Q = {
  high: { r0: 1100, r1: 4300, fine: 1100, house: 5200, shade: 2300, max: [1300, 4600, 700, 2600] },
  low: { r0: 500, r1: 2500, fine: 750, house: 3200, shade: 0, max: [260, 1500, 160, 0] },
};
const LEAF = ["#4f6a34", "#6b7f3f", "#3e5a30", "#77804a"], WALL = ["#d9d2c2", "#c8b99c", "#e4dfd3", "#b9ab93"], ROOF = ["#8a4f3a", "#6f6a66", "#a0674a", "#5d5550"];
const LIGHT_R = 17000, LIGHT_MAX = 2600;
const v3 = (h) => `vec3(${hexLinear(h).map((v) => v.toFixed(5)).join(",")})`;
const pal = (L, t) => `(${t}<.25?${v3(L[0])}:${t}<.5?${v3(L[1])}:${t}<.75?${v3(L[2])}:${v3(L[3])})`;

// a crown: rings [radius, height] of n sides, a little uneven by the hash, closed by a top; colour = how much light reaches it
function crown(n, rings) {
  const P = [], C = [], I = [];
  rings.forEach(([r, y], k) => { for (let i = 0; i < n; i++) { const j = 0.84 + 0.32 * b8(h32(i + 3 * k, 611), 0), a = ((i + (k & 1) * 0.5) / n) * 2 * Math.PI, c = 0.42 + 0.62 * y; P.push(Math.cos(a) * r * j, y + (b8(h32(i, 612 + k), 1) - 0.5) * 0.08, Math.sin(a) * r * j); C.push(c, c, c); } });
  P.push(0, 1, 0); C.push(1.08, 1.08, 1.08);
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + ((i + 1) % n), c = a + n, d = b + n; I.push(a, c, b, b, c, d); }
  const t = P.length / 3 - 1, o = (rings.length - 1) * n; for (let i = 0; i < n; i++) I.push(o + i, t, o + ((i + 1) % n));
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
// a house: walls, a gable roof with eaves, and windows (high); colour.r = the part (0 wall, 1 roof, 2 window)
function houseGeo(win) {
  const P = [], C = [], D = 0.72, E = 0.56, O = 0.1;
  const q = (a, b, c, d, p) => { for (const v of d ? [a, b, c, a, c, d] : [a, b, c]) { P.push(...v); C.push(p, p, p); } };
  for (const s of [1, -1]) {
    q([-s, 0, s * D], [s, 0, s * D], [s, E, s * D], [-s, E, s * D], 0); q([s, 0, s * D], [s, 0, -s * D], [s, E, -s * D], [s, E, s * D], 0);
    q([s, E, s * D], [s, E, -s * D], [s, 1, 0], null, 0);
    const y = E - O * ((1 - E) / D); q([-s * 1.08, y, s * (D + O)], [s * 1.08, y, s * (D + O)], [s * 1.08, 1, 0], [-s * 1.08, 1, 0], 1);
    if (win) for (const x of [-0.5, 0.35]) q([s * x - 0.13, 0.2, s * (D + 0.012)].map((v, i) => (i ? v : s * x - s * 0.13)), [s * x + s * 0.13, 0.2, s * (D + 0.012)], [s * x + s * 0.13, 0.42, s * (D + 0.012)], [s * x - s * 0.13, 0.42, s * (D + 0.012)], 2);
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  return g;
}
const TURN = "float cT=cos(iB.y),sT=sin(iB.y);";

export function createScatter({ gl, quality, world, height, own }) {
  const K = Q[quality] || Q.high, group = new THREE.Group(); group.name = "countryside";
  const ok = siteFilter(world, height), units = new Map();
  let anchor = [0, 0, 0], sig = -1, built = 0, buildMs = 0, sun = { x: 0, z: 1, cot: 1, a: 0 };
  const uFade = { value: new THREE.Vector2(K.r0, K.r1) }, uLit = { value: 0 };
  // where an instance stands and how big it still is: a tree of rank r shrinks away as it nears r1 − r·(r1 − r0)
  const IN = "attribute vec4 iA;attribute vec4 iB;uniform vec2 uFade;", SIZE = "float dE=distance((modelMatrix*vec4(iA.xyz,1.)).xyz,cameraPosition),lim=uFade.y-iB.w*(uFade.y-uFade.x),kS=1.-smoothstep(lim*.86,lim,dE);";
  const mk = (geo, mat, n, name) => {
    own.geo.add(geo); own.mat.add(mat);
    const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    a.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("iA", a); geo.setAttribute("iB", b); geo.instanceCount = 0;
    const m = new THREE.Mesh(geo, mat); m.name = name; m.frustumCulled = false; m.visible = false; group.add(m);
    return { m, a, b, n: 0, max: n, geo };
  };
  const patch = (mat, extra) => { const f0 = mat.onBeforeCompile; mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { uFade, uLit }); f0(sh); if (extra) extra(sh); }; return mat; };
  const treeMat = patch(gl.solid({ vertexColors: true }, "tree", {
    vPars: IN, vNormal: `${TURN}vec3 objectNormal=normalize(vec3((normal.x*cT-normal.z*sT)/iA.w,normal.y/iB.x*1.6,(normal.x*sT+normal.z*cT)/iA.w));`,
    vBegin: `${SIZE}vec3 transformed=iA.xyz+kS*vec3((position.x*cT-position.z*sT)*iA.w,position.y*iB.x,(position.x*sT+position.z*cT)*iA.w);vColor.rgb*=${pal(LEAF, "iB.z")}*(.82+.36*fract(iB.z*4.));`,
  }));
  const houseMat = patch(gl.solid({ vertexColors: true }, "house", {
    vPars: IN + "varying float vWin;", vNormal: `${TURN}vec3 objectNormal=vec3(normal.x*cT-normal.z*sT,normal.y,normal.x*sT+normal.z*cT);`,
    vBegin: `vec3 transformed=iA.xyz+vec3((position.x*cT-position.z*sT)*iA.w,position.y*iB.x,(position.x*sT+position.z*cT)*iA.w);float pT=color.r;vWin=pT>1.5?step(.35,fract(iB.z*13.+position.x*3.)):0.;vColor.rgb=pT<.5?${pal(WALL, "iB.z")}:pT<1.5?${pal(ROOF, "fract(iB.z*7.)")}:vec3(.045,.06,.07);`,
    fPars: "varying float vWin;uniform float uLit;", fColor: "totalEmissiveRadiance+=vec3(1.,.62,.27)*step(.5,vWin)*uLit;",
  }));
  const L = {
    fine: K.max[0] ? mk(crown(7, [[0.5, 0.1], [0.95, 0.33], [0.9, 0.62], [0.52, 0.87]]), treeMat, K.max[0], "trees-near") : null,
    far: mk(crown(quality === "low" ? 4 : 5, [[0.82, 0.1], [0.84, 0.66]]), treeMat, K.max[1], "trees"),
    house: mk(houseGeo(quality !== "low"), houseMat, K.max[2], "houses"),
  };
  // the shadows of the trees and houses: a soft patch on the ground beside each, away from the sun
  const uSh = { value: new THREE.Vector4(0, 1, 1, 0) };
  if (K.max[3]) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new THREE.ShaderMaterial({
      name: "things-shadow", transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, uniforms: { uFade, uSh, uHzD: gl.U.uHzD },
      vertexShader: `attribute vec4 iA;attribute vec4 iB;uniform vec2 uFade;uniform vec4 uSh;varying vec2 vQ;varying float vA;varying vec3 vE;
void main(){${SIZE}float l=min(iB.x*uSh.z*.5,iB.x*2.2);vec2 u=uSh.xy,p=vec2(-u.y,u.x);vec2 o=u*(l+position.x*(iA.w*.95+l))+p*position.z*iA.w*.95;
vec4 w=modelMatrix*vec4(iA.x+o.x*kS,iA.y+.12,iA.z+o.y*kS,1.);vQ=position.xz;vE=w.xyz-cameraPosition;vA=uSh.w*(1.-smoothstep(${K.shade * 0.6}.,${K.shade}.,dE));gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: "uniform float uHzD;varying vec2 vQ;varying float vA;varying vec3 vE;void main(){float r=dot(vQ,vQ);if(r>1.)discard;gl_FragColor=vec4(0.,0.,0.,vA*(1.-smoothstep(.35,1.,r))*exp(-uHzD*uHzD*dot(vE,vE)));}",
    });
    L.shade = mk(g, m, K.max[3], "things-shadow"); L.shade.m.renderOrder = 1;
  }
  // the villages' lights
  const lg = new THREE.BufferGeometry(), lp = new THREE.BufferAttribute(new Float32Array(LIGHT_MAX * 3), 3), lw = new THREE.BufferAttribute(new Float32Array(LIGHT_MAX), 1); lg.setAttribute("position", lp); lg.setAttribute("w", lw); lg.setDrawRange(0, 0); own.geo.add(lg);
  const lm = new THREE.ShaderMaterial({
    name: "village-lights", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { uPx: { value: 1 }, uHzD: gl.U.uHzD, uK: { value: 0 } },
    vertexShader: "attribute float w;uniform float uPx;uniform float uHzD;uniform float uK;varying vec3 vC;void main(){vec4 v=viewMatrix*modelMatrix*vec4(position,1.);float d=length(v.xyz);v.xyz*=.985;gl_Position=projectionMatrix*v;gl_PointSize=uPx*clamp(900./d,1.3,3.4);vC=mix(vec3(1.,.66,.3),vec3(1.,.9,.7),fract(w*5.))*uK*(.35+.65*w)*exp(-.35*uHzD*uHzD*d*d);}",
    fragmentShader: "varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*(1.-smoothstep(.3,1.,r)),1.);}",
  });
  own.mat.add(lm);
  const lights = new THREE.Points(lg, lm); lights.name = "village-lights"; lights.frustumCulled = false; lights.visible = false; lights.renderOrder = 4; group.add(lights);
  let lit = false, lightAt = null;
  function lightUp(eye) {
    lightAt = [eye[0], eye[2]];
    let n = 0; const A = lp.array;
    for (const [i, j] of sectionsNear(eye[0], eye[2], LIGHT_R)) {
      const v = villageAt(i, j); if (!v || Math.hypot(v.x - eye[0], v.z - eye[2]) > LIGHT_R) continue;
      for (let k = 0; k < 46 && n < LIGHT_MAX; k++) {
        const h = h32(i * 97 + k, j * 89 + 13 * k), t = (b8(h, 0) * 2 - 1) * v.r * (0.35 + 0.65 * b8(h, 1)), o = (b8(h, 2) - 0.5) * 120 * (1 - Math.abs(t) / v.r * 0.6), a = k & 1;
        const x = v.x + (a ? t : o), z = v.z + (a ? o : t);
        if (ok(x, z)) { A.set([x - anchor[0], height(x, z) + 4 - anchor[1], z - anchor[2]], n * 3); lw.array[n++] = b8(h, 3); }
      }
    }
    lg.setDrawRange(0, n); lp.needsUpdate = lw.needsUpdate = true;
  }

  // ---- which sections stand near: built, kept, let go
  const key = (i, j) => i + ":" + j, R = Math.max(K.r1, K.house);
  let want = [], at = null;
  function build(eye, ms) {
    if (!at || Math.hypot(eye[0] - at[0], eye[2] - at[1]) > 220) {
      at = [eye[0], eye[2]];
      want = [];
      for (const [i, j] of sectionsNear(eye[0], eye[2], R)) if (!units.has(key(i, j))) { const c = toWorld((i + 0.5) * LAND.sec_m[0], (j + 0.5) * LAND.sec_m[1]), d = Math.hypot(c[0] - eye[0], c[1] - eye[2]); if (d < R + 900) want.push([i, j, d]); }
      want.sort((a, b) => b[2] - a[2]);   // the nearest last: popped first
      for (const [k, u] of units) if (Math.hypot(u.cx - eye[0], u.cz - eye[2]) > R * 1.5 + 1500) units.delete(k);
    }
    const t0 = performance.now();
    while (want.length && ms > 0) {
      const [i, j] = want.pop();
      units.set(key(i, j), sectionThings(i, j, { quality, ok, height })); built++; sig = -1;
      if (performance.now() - t0 > ms) break;
    }
    buildMs = performance.now() - t0;
    return want.length;
  }
  // ---- what the camera sees
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sp = new THREE.Sphere(), seen = [];
  const put = (l, A, k, u) => {
    if (l.n >= l.max) return;
    const o = l.n * 4, s = k * STRIDE;
    l.a.array[o] = A[s] + u.cx - anchor[0]; l.a.array[o + 1] = A[s + 1] - anchor[1]; l.a.array[o + 2] = A[s + 2] + u.cz - anchor[2]; l.a.array[o + 3] = A[s + 3];
    l.b.array[o] = A[s + 4]; l.b.array[o + 1] = A[s + 5]; l.b.array[o + 2] = A[s + 6]; l.b.array[o + 3] = A[s + 7]; l.n++;
  };
  function compose(camera, eye, origin) {
    camera.updateMatrixWorld(); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
    seen.length = 0; let s = 17;
    const fine = K.fine * Math.max(1, Math.tan(0.35) / Math.tan((camera.fov * Math.PI) / 360));   // a long lens (the tower's camera) brings far trees near: the finer ones there too
    for (const u of units.values()) {
      const dh = Math.max(0, Math.hypot(u.cx - eye[0], u.cz - eye[2]) - u.r), y = height(u.cx, u.cz), d = Math.hypot(dh, eye[1] - y);
      if (d > R) continue;
      sp.center.set(u.cx - origin[0], y - origin[1], u.cz - origin[2]); sp.radius = u.r + 60;
      if (!fr.intersectsSphere(sp)) continue;
      u.d = d; u.q = Math.ceil(Math.min(1, Math.max(0, (K.r1 - d) / (K.r1 - K.r0))) * 12); u.z = d < fine ? 1 : 0;
      seen.push(u); s = (Math.imul(s, 31) + Math.imul(u.i, 7919) + Math.imul(u.j, 104729) + u.q * 5 + u.z * 3 + (d < K.house ? 1 : 0) + (d < K.shade ? 11 : 0)) | 0;
    }
    if (s !== sig || !anchor.every((v, i) => v === origin[i])) {
      sig = s; if (!anchor.every((v, i) => v === origin[i])) { anchor = origin.slice(); if (lit) lightUp(eye); }
      seen.sort((a, b) => a.d - b.d);
      for (const l of Object.values(L)) if (l) l.n = 0;
      for (const u of seen) {
        const top = u.q / 12, T = u.z && L.fine ? L.fine : L.far, sh = L.shade && u.d < K.shade ? L.shade : null;
        for (let k = 0; k < u.n && u.trees[k * STRIDE + 7] <= top; k++) { put(T.n < T.max ? T : L.far, u.trees, k, u); if (sh) put(sh, u.trees, k, u); }
        if (u.d < K.house) for (let k = 0; k < u.m; k++) { put(L.house, u.houses, k, u); if (sh) put(sh, u.houses, k, u); }
      }
      for (const l of Object.values(L)) if (l) { l.geo.instanceCount = l.n; l.m.visible = l.n > 0 && (l !== L.shade || sun.a > 0); l.a.clearUpdateRanges(); l.b.clearUpdateRanges(); l.a.addUpdateRange(0, l.n * 4); l.b.addUpdateRange(0, l.n * 4); l.a.needsUpdate = l.b.needsUpdate = l.n > 0; }
    }
    if (lit && (!lightAt || Math.hypot(eye[0] - lightAt[0], eye[2] - lightAt[1]) > 2500)) lightUp(eye);
  }
  return {
    group, build, compose,
    setTime(T, sunDir, dpr) {
      const h = Math.hypot(sunDir[0], sunDir[2]) || 1; sun = { a: T.shadow || 0 };
      uSh.value.set(-sunDir[0] / h, -sunDir[2] / h, h / Math.max(0.05, sunDir[1]), sun.a); sig = -1;
      uLit.value = T.lit || 0; lit = !!T.lit; lights.visible = lit; lm.uniforms.uK.value = T.lit || 0; lightAt = null;
    },
    setPx(dpr) { lm.uniforms.uPx.value = Math.max(1, dpr || 1); },
    stats: () => ({ sections: units.size, left: want.length, built, buildMs, trees: (L.fine ? L.fine.n : 0) + L.far.n, near: L.fine ? L.fine.n : 0, houses: L.house.n, shadows: L.shade ? L.shade.n : 0, lights: lit ? lg.drawRange.count : 0 }),
  };
}
