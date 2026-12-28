// The aircraft's shadow on the ground (phase 2 of the one cockpit, lane R5): its real outline (high wing, struts, wheels, tail),
// thrown along the direction of the sun that the world shows, seen from the seat as well as from outside. One flat patch on the
// ground; its shader sends a ray from each point toward the sun and asks which parts of the aircraft stand in the way. The edge
// softens with the length of the ray and the whole fades with the height; none at night. The shape comes from the measured rows of
// data/c172s-training-values.json (wing.*, htail.*, fin.*, fuselage.*, strut.*, gear.*, tire.*) through world_ext.js shadowShape and
// shadowPose (pure, tested in Node). Only a picture.
//
//   sh = createAircraftShadow({ P, gl, own, height })
//   sh.mesh; sh.setTime(T, sunDir); sh.update(kin | null, origin)   kin = fdm.kin()
import * as THREE from "three";
import { shadowShape, shadowPose, FUS_N, CAP_N } from "./world_ext.js";

// UI constants: the sun's half width as a slope (its edge softens by this much a metre: a little over the real sun's 0.0047), the
// heights over which the shadow goes (m), how dark the ground under the belly is, and the lift of the patch over the ground (m)
export const SH = { pen: 0.0075, fade: [140, 420], belly: 0.34, lift: 0.075, reach: 6.3 };
const FRAG = `uniform vec4 uF[${FUS_N}];uniform vec4 uC[${CAP_N * 2}];uniform float uWg[8];uniform float uTl[5];uniform vec2 uFn[6];uniform vec3 uD;uniform vec3 uK;uniform float uHzD;varying vec3 vM;varying vec3 vE;
float cov(float sd,float t,float px){return clamp(.5+sd/(2.*(px+${SH.pen}*abs(t))),0.,1.);}
vec4 fusAt(float X){vec4 a=uF[0];for(int i=1;i<${FUS_N};i++){vec4 b=uF[i];if(X<=b.x)return mix(a,b,clamp((X-a.x)/(b.x-a.x),0.,1.));a=b;}return a;}
void main(){vec3 p=vM,d=uD;float px=.35*length(fwidth(vM)),s=0.;
{float l2=d.y*d.y+d.z*d.z,cy=1.1,X=0.,t=0.;vec4 q=uF[4];for(int k=0;k<4;k++){t=-((p.y-cy)*d.y+p.z*d.z)/l2;X=-(p.x+t*d.x);q=fusAt(X);cy=q.y;}
vec2 n=vec2(d.z,-d.y)/sqrt(l2),e=abs(vec2(q.z*n.x,q.w*n.y));float sd=mix(length(e),e.x+e.y,.45)-abs((p.y-q.y)*n.x+p.z*n.y);
sd=min(sd,min(X,7.7-X)*sqrt(l2));if(t>0.)s=cov(sd,t,px);}
for(int k=0;k<2;k++){float g=k==0?-1.:1.,m=uWg[7],t=-(p.y-uWg[6]-m*p.z*g)/(d.y-m*d.z*g);vec3 q=p+t*d;float y=q.z*g,X=-q.x,u=clamp((y-uWg[2])/(uWg[5]-uWg[2]),0.,1.);
float le=uWg[0]+uWg[3]*u,ch=mix(uWg[1],uWg[4],u);float sd=min(min(X-le,le+ch-X),uWg[5]-y-.35*smoothstep(.25,.9,(X-le)/ch)*step(4.8,y));if(t>0.&&y>-.02)s=max(s,cov(sd*max(abs(d.y),.3),t,px));}
{float t=(uTl[0]-p.y)/d.y;vec3 q=p+t*d;float y=abs(q.z),X=-q.x,le=mix(uTl[2],uTl[3],clamp(y/uTl[1],0.,1.));float sd=min(min(X-le,uTl[4]-X),uTl[1]-y);if(t>0.)s=max(s,cov(sd*max(abs(d.y),.3),t,px));}
{float dz=abs(d.z)<.02?(d.z<0.?-.02:.02):d.z,t=-p.z/dz;vec2 q=vec2(-(p.x+t*d.x),p.y+t*d.y);float sd=1e3;for(int i=0;i<6;i++){vec2 a=uFn[i],b=uFn[i==5?0:i+1],e=normalize(b-a);sd=min(sd,(q.x-a.x)*e.y-(q.y-a.y)*e.x);}
if(t>0.)s=max(s,cov(sd*max(abs(d.z),.12),t,px));}
for(int i=0;i<${CAP_N};i++){vec4 a=uC[i*2],b=uC[i*2+1];vec3 w=p-a.xyz,u=b.xyz-a.xyz;float tw=dot(w,d);w-=d*tw;u-=d*dot(u,d);float k=clamp(dot(w,u)/max(dot(u,u),1e-6),0.,1.),t=-tw;
if(t>-.4){float pw=px+${SH.pen}*abs(t);s=max(s,cov(a.w-length(w-k*u),t,px)*min(1.,a.w/pw));}}
float r=length(vec2((p.x+3.1)*.36,p.z*.62)),ao=uK.y*exp(-r*r*1.3)+uK.y*.6*exp(-pow((p.x+2.8)/1.1,2.)-pow(p.z/4.6,4.));
float al=1.-(1.-s*uK.x)*(1.-ao);gl_FragColor=vec4(0.,0.,0.,al*exp(-uHzD*uHzD*dot(vE,vE)));}`;

export function createAircraftShadow({ P, gl, own, height }) {
  const S = shadowShape(P), pose = new Float64Array(12), sun = { x: 0, y: 1, z: 0 };
  let dark = 0;
  const caps = new Float32Array(CAP_N * 8); S.caps.forEach((c, i) => caps.set([-c[0], c[1], c[2], c[6], -c[3], c[4], c[5], 0], i * 8));
  const U = {
    uF: { value: new Float32Array(S.fus.flat()) }, uC: { value: caps }, uWg: { value: new Float32Array(S.wing) }, uTl: { value: new Float32Array(S.tail) }, uFn: { value: new Float32Array(S.fin.flat()) },
    uD: { value: new THREE.Vector3(0, 1, 0) }, uK: { value: new THREE.Vector3() }, uHzD: gl.U.uHzD, uB: { value: new THREE.Matrix3() }, uB0: { value: new THREE.Vector3() },
  };
  const g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(12), 3).setUsage(THREE.DynamicDrawUsage); own.geo.add(g);
  g.setAttribute("position", pos); g.setIndex([0, 1, 2, 0, 2, 3]);
  const mat = new THREE.ShaderMaterial({
    name: "aircraft-shadow", transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8, uniforms: U,
    vertexShader: "uniform mat3 uB;uniform vec3 uB0;varying vec3 vM;varying vec3 vE;void main(){vec4 w=modelMatrix*vec4(position,1.);vM=uB*(position-uB0);vE=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader: FRAG,
  });
  own.mat.add(mat);
  const mesh = new THREE.Mesh(g, mat); mesh.name = "aircraft-shadow"; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.visible = false;
  return {
    mesh, shape: S,
    setTime(T, dir) { dark = T.shadow || 0; sun.x = dir[0]; sun.y = dir[1]; sun.z = dir[2]; },
    // the patch: along the sun's azimuth from the near end of the shadow (or of the dark under the belly) to its far end, on the
    // plane of the ground there
    update(kin, origin) {
      mesh.visible = false;
      if (!kin || !(dark > 0) || !(sun.y > 0.02)) return;
      const A = shadowPose(P, kin, pose), cx = A[9] - A[0] * 3.2 + A[1] * 1.2, cy = A[10] - A[3] * 3.2 + A[4] * 1.2, cz = A[11] - A[6] * 3.2 + A[7] * 1.2;   // the aircraft's middle
      const h0 = Math.max(0, cy - height(cx, cz)), sh = Math.hypot(sun.x, sun.z) || 1e-6, ux = -sun.x / sh, uz = -sun.z / sh, cot = sh / sun.y;
      let L = h0 * cot, gx = cx + ux * L, gz = cz + uz * L, gy = height(gx, gz);
      L = Math.max(0, cy - gy) * cot; gx = cx + ux * L; gz = cz + uz * L; gy = height(gx, gz);
      const up = cy - gy, k = Math.min(1, Math.max(0, (SH.fade[1] - up) / (SH.fade[1] - SH.fade[0])));
      if (!(k > 0)) return;
      const belly = SH.belly * Math.min(1, Math.max(0, 1 - (h0 - 1.6) / 4));
      const R = SH.reach + up * SH.pen, far = R / sun.y, a0 = belly > 0 ? Math.min(-R - L, -far) : -far, a1 = far;
      const sx = (height(gx + 4, gz) - height(gx - 4, gz)) / 8, sz = (height(gx, gz + 4) - height(gx, gz - 4)) / 8, V = pos.array;
      for (let i = 0; i < 4; i++) {
        const a = i === 0 || i === 3 ? a0 : a1, b = i < 2 ? -R : R, x = ux * a - uz * b, z = uz * a + ux * b;
        V[i * 3] = gx + x - origin[0]; V[i * 3 + 1] = gy + sx * x + sz * z + SH.lift - origin[1]; V[i * 3 + 2] = gz + z - origin[2];
      }
      pos.needsUpdate = true;
      U.uB.value.set(A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]);   // the transpose: world → model
      U.uB0.value.set(A[9] - origin[0], A[10] - origin[1], A[11] - origin[2]);
      U.uD.value.set(A[0] * sun.x + A[3] * sun.y + A[6] * sun.z, A[1] * sun.x + A[4] * sun.y + A[7] * sun.z, A[2] * sun.x + A[5] * sun.y + A[8] * sun.z);
      U.uK.value.set(dark * k, belly * (dark > 0 ? 1 : 0), 0);
      mesh.visible = true;
    },
  };
}
