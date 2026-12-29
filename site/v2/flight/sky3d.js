// The sky of the outside world (phase 2 of the one cockpit, lane R5): a dome that follows the camera, painted per pixel. A smooth
// gradient (dithered: no bands), the haze band over the horizon that the visibility gives, the sun or the moon with a soft glow at
// the place world.js TIMES gives, thin high clouds, faint far hills, and the stars at night. Only a picture: the clouds and the
// hills say nothing of the weather or of the ground (data/world.json has neither), the stars are no real constellations.
//
//   sky = createSky({ quality, U, own })      U = the shared uniforms of world_gl.js; own.geo / own.mat collect what to free
//   sky.group                                  added to the world's scene
//   sky.setTime(T, vis_m), sky.follow(camera, eye, vis_m)   T = a row of TIMES
import * as THREE from "three";
import { HAZE_GLSL } from "./world_gl.js";
import { h32, b8 } from "./land.js";

// the haze's depth (m): with the visibility V the sky keeps exp(−3.912·H/(V·sin(elevation))) of its own colour
const HAZE_H = 900;
// the clouds' height over the plain (m), the size of their pattern (m) and how much of the sky they veil at most
const CLOUD_H = 6500, CLOUD_M = 23000;
const N_STARS = { high: 1500, low: 650 };

export function createSky({ quality, U, own }) {
  const low = quality === "low", group = new THREE.Group(); group.name = "sky";
  const V = {
    uNz: U.uNz, uHzS: U.uHzS, uHzA: U.uHzA, uHzG: U.uHzG, uHzD: U.uHzD, uSunD: U.uSunD, uSunH: U.uSunH, uZen: U.uZen,
    uGlow: { value: new THREE.Vector4() }, uDisc: { value: new THREE.Vector4() }, uCloud: { value: new THREE.Vector4() }, uEye: { value: new THREE.Vector3() }, uBand: { value: new THREE.Vector2() },
  };
  const geo = new THREE.SphereGeometry(1, 24, 12); own.geo.add(geo);
  const mat = new THREE.ShaderMaterial({
    name: "sky", side: THREE.BackSide, depthWrite: false, fog: false, uniforms: V,
    // at the far plane and drawn after the ground: only the pixels that the ground leaves free are painted
    vertexShader: "varying vec3 vD;void main(){vD=(modelMatrix*vec4(position,0.)).xyz;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}",
    // the colours are the screen's own (sRGB): the haze of the ground is mixed there too. The clouds are read outside any branch with
    // the hardware's own mip level: a level worked out per pixel costs a third of the sky again in software drawing
    fragmentShader: `${low ? "#define LOW\n" : ""}uniform sampler2D uNz;uniform vec3 uZen;uniform vec4 uGlow;uniform vec4 uDisc;uniform vec4 uCloud;uniform vec3 uEye;uniform vec2 uBand;varying vec3 vD;
${HAZE_GLSL}
void main(){vec3 d=normalize(vD);float y=d.y,px=max(fwidth(y),1e-5);vec3 hz=hazeSky(d);
float up=max(y,0.);vec3 c=mix(hz,uZen,sqrt(up));float mu=dot(d,uSunD),m1=max(mu,0.),m6=m1*m1*m1;m6*=m6;float m7=m6*m1,m48=m6*m6;m48*=m48;m48*=m48;float m384=m48*m48;m384*=m384;m384*=m384;
{float H=max(uCloud.x-uEye.y,800.)/uCloud.y;vec2 q=uEye.xz/uCloud.y+d.xz/max(y,.012)*H;
vec4 N=texture2D(uNz,q*vec2(1.,2.3),.6);float n=N.g,b=N.b;
#ifdef LOW
n=n*.78+N.a*.14+N.r*.08;
#else
vec4 M=texture2D(uNz,mat2(.8,.6,-.6,.8)*q*vec2(2.7,4.9),1.9);n=n*.55+M.g*.3+M.a*.09+M.r*.06;b=texture2D(uNz,q*.31).b;
#endif
float a=smoothstep(uCloud.w,uCloud.w+.4,n+.55*(b-.5))*smoothstep(.012,.2,y)*uCloud.z;
c=mix(c,mix(vec3(max(max(c.r,c.g),c.b)),uGlow.rgb,.62+.3*m6),a);}
c+=uGlow.rgb*uGlow.a*(.55*m384+.26*m48+.13*m7);
float t=exp(-uBand.x/max(up,1e-4));c=mix(hz+uGlow.rgb*uGlow.a*(.2*m48+.1*m7),c,t);
c=mix(c,uDisc.rgb,smoothstep(uDisc.a-6e-6,uDisc.a+6e-6,mu)*(1.-(1.-t)*.45));
if(y>-.002&&y<.03&&uBand.y>0.){float az=atan(d.x,-d.z)*.15915494;
float h1=texture2D(uNz,vec2(az*3.,.31),0.).b*.012-.0025+texture2D(uNz,vec2(az*11.,.77),0.).g*.0025,h2=texture2D(uNz,vec2(az*2.+.37,.63),0.).b*.017-.005+texture2D(uNz,vec2(az*17.,.13),0.).g*.002;
vec3 g=hz*uHzG;c=mix(c,mix(hz,g,.55),clamp((h2-y)/px+.5,0.,1.)*uBand.y*.75);c=mix(c,g,clamp((h1-y)/px+.5,0.,1.)*uBand.y);}
c=mix(c,hz*uHzG,clamp(.5-y/px,0.,1.));
float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
gl_FragColor=vec4(c+(ig-.5)/255.,1.);}`,
  });
  own.mat.add(mat);
  const dome = new THREE.Mesh(geo, mat); dome.name = "sky-dome"; dome.renderOrder = 10; dome.frustumCulled = false; group.add(dome);

  // the stars: points on the dome, by the hash; brighter ones fewer, none near the horizon's haze
  const n = N_STARS[quality] || N_STARS.high, P = new Float32Array(n * 3), S = new Float32Array(n), K = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const h = h32(i, 77001), g = h32(i, 77002), y = (h & 65535) / 65535, a = ((h >>> 16) / 65535) * 2 * Math.PI, r = Math.sqrt(1 - y * y), m = b8(g, 0) ** 5, w = b8(g, 1);
    P.set([r * Math.cos(a), y, r * Math.sin(a)], i * 3); S[i] = 1.5 + 2 * m;
    const l = (0.45 + 0.55 * m) * Math.min(1, Math.max(0, (y - 0.05) / 0.3)); K.set([l * (0.86 + 0.14 * w), l * (0.9 + 0.06 * w), l], i * 3);
  }
  const sg = new THREE.BufferGeometry(); own.geo.add(sg);
  sg.setAttribute("position", new THREE.BufferAttribute(P, 3)); sg.setAttribute("sz", new THREE.BufferAttribute(S, 1)); sg.setAttribute("col", new THREE.BufferAttribute(K, 3));
  const sm = new THREE.ShaderMaterial({
    name: "stars", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, uniforms: { uPx: { value: 1 }, uK: { value: 1 } },
    vertexShader: "attribute float sz;attribute vec3 col;uniform float uPx;varying vec3 vC;void main(){vC=col;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;gl_PointSize=sz*uPx;}",
    fragmentShader: "uniform float uK;varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*uK*(1.-smoothstep(.35,1.,r)),1.);}",
  });
  own.mat.add(sm);
  const stars = new THREE.Points(sg, sm); stars.name = "stars"; stars.renderOrder = -9; stars.frustumCulled = false; stars.visible = false; group.add(stars);

  return {
    group, dome, stars,
    setTime(T, vis_m) {
      const k = T.sky || {}, g = new THREE.Color(k.glow || "#ffffff"), s = new THREE.Color(k.disc || "#ffffff"), sr = (c) => { const h = c.getHex(THREE.SRGBColorSpace); return [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]; };
      V.uGlow.value.set(...sr(g), k.glow_k ?? 0.5); V.uDisc.value.set(...sr(s), Math.cos((k.disc_deg ?? 0.36) * Math.PI / 180));
      V.uCloud.value.set(CLOUD_H, CLOUD_M, k.cloud ?? 0.5, k.cloud_from ?? 0.5);
      stars.visible = !!k.stars;
      sm.uniforms.uK.value = 1; this.setVis(vis_m);
    },
    setVis(vis_m) { V.uBand.value.x = 3.912 * HAZE_H / vis_m; V.uBand.value.y = Math.min(1, Math.max(0, (vis_m - 14000) / 22000)) * 0.6; sm.uniforms.uK.value = Math.min(1, vis_m / 30000); },
    follow(camera, eye, dpr) { group.position.copy(camera.position); group.scale.setScalar(camera.far * 0.9); V.uEye.value.fromArray(eye); sm.uniforms.uPx.value = Math.max(1, dpr || 1); },
  };
}
