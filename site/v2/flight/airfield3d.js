// The standing things of an airfield (phase 2 of the one cockpit, lane R5): the material of its buildings (weathered walls, windows
// lit from inside at dusk and at night), the buildings' shadows on the ground, and the wind socks, which point down the wind of
// the flight model and rise with its speed. A game drawing: the sock's size and the speed at which it stands straight are UI
// constants (docs: needs_review), not a wind instrument.
//
//   af = createAirfield({ gl, own })
//   af.boxMat                              for structureArrays' meshes (attribute lit)
//   af.shadowMesh(apt, anchor)             → a mesh to add to the airport's group; af.setTime fills it for the sun
//   af.tufts                               quality "high": tufts of grass round the eye beside the pavement, one draw call; the vertex
//                                          shader puts them (af.setTufts(y | null): the field's height in the scene, null = none)
//   af.sock                                one mesh, both socks of the nearest airport: af.setSocks(sites, y, origin)
//   af.setWind({ dir_deg, kt } | null, t)  the wind it comes from (degrees), its speed, the clock of the flutter (s; the same t: still)
//   af.setTime(T, sunDir)
import * as THREE from "three";
import { structureShadows, hexLinear, GROUND_COL } from "./world_geom.js";
import { FIELD_GLSL } from "./world_gl.js";
import { h32, b8 } from "./land.js";

// the sock as drawn (m): the mast's height, the sock's length, its mouth's and its tail's radius; it hangs at SOCK_DOWN (rad) in calm
// air and stands straight from SOCK_KT on
const MAST_M = 6, SOCK_M = 3.6, SOCK_R = [0.45, 0.22], SOCK_DOWN = 1.4, SOCK_KT = 15, BANDS = 5;
const SHADOW_LIFT = 0.05;
// the tufts: so many in a square tile of this side (m; it divides the floating origin's grid, so they stay put when it moves), seen to
// half a tile, as high as this (m), each of so many blades; near the eye a blade is a thin leaf, further off it widens to a clump, so
// that it is neither a cartoon leaf at the wing tip nor a flicker of single pixels at the far edge
const TUFTS = 5200, TILE_M = 128, TUFT_H = [0.06, 0.2], BLADES = 5;

export function createAirfield({ gl, own }) {
  const uTy = { value: 0 }, uLit = { value: 0 }, uW = { value: new THREE.Vector4(0, 1, SOCK_DOWN, 0) };
  const withU = (m, u) => { const f0 = m.onBeforeCompile; m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, u); f0(sh); }; own.mat.add(m); return m; };
  const boxMat = withU(gl.solid({ vertexColors: true }, "box", {
    vPars: "attribute float lit;varying float vLit;varying float vY;", vMain: "vLit=lit;vY=transformed.y;", fPars: "varying float vLit;varying float vY;uniform float uLit;",
    fColor: "{vec4 n=texture2D(uNz,vec2(vPs.x+vPs.y,vY)*vec2(.06,.021));diffuseColor.rgb*=.9+.2*n.g;totalEmissiveRadiance+=vec3(1.,.72,.4)*vLit*uLit*(vLit>.5?diffuseColor.rgb*1.6+.35:diffuseColor.rgb*2.);}",
  }), { uLit });

  // ---- the buildings' shadows
  const shadowMat = new THREE.MeshBasicMaterial({ name: "structure-shadow", color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -5, fog: false });
  own.mat.add(shadowMat);
  const shadows = [];
  function shadowMesh(apt, anchor) {
    const g = new THREE.BufferGeometry(), n = (apt.structures || []).length * 2 * 3 * 10; own.geo.add(g);
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.Mesh(g, shadowMat); m.name = "structure-shadows"; m.renderOrder = 1; m.frustumCulled = false; m.visible = false;
    shadows.push({ apt, anchor, m, y: apt.elev_ft * 0.3048 + SHADOW_LIFT }); return m;
  }

  // ---- the tufts of grass
  let tufts = null;
  if (!gl.low) {
    const g = new THREE.InstancedBufferGeometry(), P = [], E = [], A = new Float32Array(TUFTS * 4), v = (x) => x.toFixed(4); own.geo.add(g);
    for (let i = 0; i < BLADES; i++) { const a = i * 2.4 + 0.4, r = 0.1 + 0.07 * (i % 3), t = r + 0.16 + 0.12 * (i % 2); for (const [k, y, e] of [[r, 0, 1], [r, 0, -1], [t, 0.62 + 0.095 * i, 0]]) { P.push(Math.cos(a) * k, y, Math.sin(a) * k); E.push(-Math.sin(a) * e, Math.cos(a) * e); } }
    for (let i = 0; i < TUFTS; i++) { const h = h32(i, 9001), k = h32(i, 9002); A.set([((h & 65535) / 65536) * TILE_M, ((h >>> 16) / 65536) * TILE_M, b8(k, 0), b8(k, 1)], i * 4); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute("aE", new THREE.Float32BufferAttribute(E, 2)); g.setAttribute("iT", new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = TUFTS;
    const col = hexLinear(GROUND_COL.airfield);
    tufts = new THREE.Mesh(g, withU(gl.solid({ side: THREE.DoubleSide }, "tufts", {
      vPars: `attribute vec4 iT;attribute vec2 aE;uniform float uTy;varying vec3 vTc;${FIELD_GLSL}`, vNormal: "vec3 objectNormal=vec3(0.,1.,0.);",
      vBegin: `vec2 tp=iT.xy+${TILE_M}.*floor((cameraPosition.xz-iT.xy)/${TILE_M}.+.5),ts=stOf(tp);float te=max(max(inRw(ts),inTx(ts)),inRp(ts)),td=distance(tp,cameraPosition.xz),tk=te>-.4||te<-80.?0.:smoothstep(1.,4.,td)*(1.-smoothstep(${TILE_M * 0.3},${TILE_M * 0.48},td));
tk*=mix(${v(TUFT_H[0])},${v(TUFT_H[1])},iT.z*iT.z*iT.z+.35*step(-1.8,te));float ta=iT.w*6.283,tw=min(tk*2.6,.42);vec2 tl=position.xz+aE*mix(.035,.17,smoothstep(5.,32.,td));vec3 transformed=vec3(tp.x,uTy,tp.y)+vec3(tl.x*cos(ta)-tl.y*sin(ta),position.y,tl.x*sin(ta)+tl.y*cos(ta))*vec3(tw,tk,tw);
vTc=vec3(${col.map(v).join(",")})*(.62+.62*position.y)*(.85+.4*iT.w)*mix(vec3(1.),vec3(1.4,1.2,.9),step(.85,iT.w));`,
      fPars: "varying vec3 vTc;", fColor: "diffuseColor.rgb=vTc;", up: true,
    }), { uTy })); tufts.name = "tufts"; tufts.frustumCulled = false; tufts.visible = false;
  }

  // ---- the socks: rings along the axis; the vertex shader bends them by the wind. aS = the place along the sock (0..1; −1 the mast)
  const P = [], C = [], S = [], I = [], N = 8, or = hexLinear("#e8601c"), wh = hexLinear("#efece4"), gr = hexLinear("#c9ccce");
  for (const k of [0, 1]) {
    for (let b = 0; b < BANDS; b++) for (let i = 0; i < N; i++) {
      const o = S.length;
      for (const [s, j] of [[b / BANDS, i], [b / BANDS, i + 1], [(b + 1) / BANDS, i + 1], [(b + 1) / BANDS, i]]) { const a = (j / N) * 2 * Math.PI; P.push(Math.cos(a), Math.sin(a), k); C.push(...(b & 1 ? wh : or)); S.push(s); }
      I.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    for (let i = 0; i < 4; i++) { const o = S.length; for (const [y, j] of [[0, i], [0, i + 1], [1, i + 1], [1, i]]) { const a = (j / 4) * 2 * Math.PI; P.push(Math.cos(a) * 0.06, y, k + Math.sin(a) * 0.06); C.push(...gr); S.push(-1); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  }
  const sg = new THREE.BufferGeometry(); own.geo.add(sg);
  sg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); sg.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); sg.setAttribute("aS", new THREE.Float32BufferAttribute(S, 1)); sg.setIndex(I);
  sg.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(0).map((v, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const uAt = { value: [new THREE.Vector3(), new THREE.Vector3()] };
  const sockMat = withU(gl.solid({ vertexColors: true, side: THREE.DoubleSide }, "sock", {
    vPars: "attribute float aS;uniform vec4 uW;uniform vec3 uAt[2];",
    vNormal: "float fl=uW.w*step(0.,aS),th=uW.z+.05*sin(fl*5.3+aS*4.);vec2 wd=uW.xy;wd=normalize(wd+vec2(-wd.y,wd.x)*.07*sin(fl*3.1+aS*5.)*step(.001,fl));vec3 aD=vec3(wd.x*cos(th),-sin(th),wd.y*cos(th)),aR=vec3(-wd.y,0.,wd.x),aU=cross(aR,aD);vec3 objectNormal=aS<0.?normalize(vec3(position.x,0.,mod(position.z+.5,1.)-.5)):normalize(aR*position.x+aU*position.y);",
    vBegin: `int kA=aS<0.?int(floor(position.z+.5)):int(position.z);vec3 transformed=uAt[kA]+(aS<0.?vec3(position.x,position.y*${(MAST_M + 0.4).toFixed(2)},position.z-float(kA)):vec3(0.,${MAST_M.toFixed(2)},0.)+aD*(.12+aS*${SOCK_M.toFixed(2)})+(aR*position.x+aU*position.y)*mix(${SOCK_R[0]},${SOCK_R[1]},aS));`,
  }), { uW, uAt });
  const sock = new THREE.Mesh(sg, sockMat); sock.name = "wind-socks"; sock.frustumCulled = false; sock.visible = false;
  return {
    boxMat, shadowMesh, sock, tufts,
    setTufts(y) { if (tufts) { tufts.visible = y !== null; if (y !== null) uTy.value = y; } },
    setSocks(sites, y, origin) { sock.visible = sites.length === 2; sites.forEach((p, i) => uAt.value[i] && uAt.value[i].set(p[0] - origin[0], y - origin[1], p[1] - origin[2])); },
    setWind(w, t = 0) {
      const kt = w && w.kt > 0 ? w.kt : 0, a = w ? (w.dir_deg * Math.PI) / 180 : 0, k = Math.min(1, kt / SOCK_KT);
      if (kt > 0) { uW.value.x = -Math.sin(a); uW.value.y = Math.cos(a); }
      uW.value.z = SOCK_DOWN * (1 - k) ** 1.4 + 0.04; uW.value.w = kt > 1 ? t * (0.6 + k) : 0;
    },
    setTime(T, dir) {
      uLit.value = T.lit || 0; shadowMat.opacity = T.shadow || 0;
      for (const s of shadows) {
        s.m.visible = shadowMat.opacity > 0; if (!s.m.visible) continue;
        const A = s.m.geometry.attributes.position, V = A.array; let n = 0;
        for (const H of structureShadows(s.apt, dir)) for (let i = 1; i + 1 < H.length && n + 9 <= V.length; i++) for (const p of [H[0], H[i + 1], H[i]]) { V[n++] = p[0] - s.anchor[0]; V[n++] = s.y - s.anchor[1]; V[n++] = p[1] - s.anchor[2]; }
        s.m.geometry.setDrawRange(0, n / 3); A.needsUpdate = true;
      }
    },
  };
}
