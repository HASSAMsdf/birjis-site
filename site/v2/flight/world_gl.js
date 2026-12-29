// The shaders of the outside world (phase 2 of the one cockpit, lane R5): what the ground, the pavement, the paint and the haze look
// like, per pixel. Everything here is a picture: heights, pavement outlines and markings come from world_geom.js as before.
// three.js's own Lambert materials keep the lights; this file writes their diffuse colour and their fog.
//
//   gl = createWorldGL({ quality, noise })    noise = the tileable texture of world_geom.noisePixels (four channels:
//        r fine grain, g clouds of a middle size, b large soft clouds, a rounded cells: tree tops, gravel)
//   gl.terrain(), gl.pave(), gl.paint(hex), gl.solid(opts, key, patch)   materials (each gets the haze)
//   gl.U                                      the shared uniforms, by name (world.js sets them: setHaze, setField)
//   gl.setHaze({ sky, anti, ground, sun, density })   the haze's colours as seen (sRGB triples): sky = the sky's horizon toward the
//        sun, anti = away from it, ground = the share of it that far ground keeps; density = the exp² fog's
//   gl.setField(apt, origin)                  the nearest airport's pavement in its runway's frame: along the runway from its first
//        end and across it (m), so that the seams, the rubber, the mown strips and the edges follow it
//   HAZE_GLSL                                 the haze for other shaders (the sky's horizon uses the same function)
//
// Quality "low" (phones) drops the finest noise, the crop rows and the worn edges (LOW is not defined on "high").
import * as THREE from "three";
import { LAND, LAND_GLSL, KINDS, WOOD_COL, VERGE_COL, TRACK_COL, ROAD_COL, HEDGE_COL, TOWN_COL, WATER_COL } from "./land.js";
import { GROUND_COL, hexLinear } from "./world_geom.js";

const v3 = (hex) => { const c = hexLinear(hex); return `vec3(${c.map((v) => v.toFixed(5)).join(",")})`; };
const MAX_SEG = 6;

// the haze: toward the sun one colour, away from it another; far ground a little darker, so that the horizon is a line
export const HAZE_GLSL = `uniform vec3 uHzS;uniform vec3 uHzA;uniform vec3 uHzG;uniform vec3 uSunD;uniform vec2 uSunH;uniform float uHzD;
vec3 hazeSky(vec3 d){float s=.5+.5*dot(d.xz,uSunH)*inversesqrt(dot(d.xz,d.xz)+1e-9);return mix(uHzA,uHzS,s*s*(1.5-.5*s));}
`;
// a line of half width hw at distance d, fp metres to a pixel: its share of the pixel
const LINE_GLSL = `float lineA(float d,float hw,float fp){return clamp((hw-d)/fp+.5,0.,1.)*min(1.,2.*hw/fp);}
`;
// the noise at a place for a pixel of ld = log2(texels a metre-wide tile would give): one level for all the reads of a pixel, so that
// they may stand inside branches (a read with its own gradients costs several times more on small GPUs and in software)
const NOISE_GLSL = `#define NZ(p,k) textureLod(uNz,(p)*k,ld+log2(k))
float lodOf(vec2 p,out float fp){vec2 a=dFdx(p),b=dFdy(p);float u=dot(a,a),v=dot(b,b);fp=max(sqrt(max(u,v)),.003);return .25*log2(max(u,1e-9)*max(v,1e-9))+${Math.log2(256)}.4;}
`;
// the pavement of the nearest airport in its runway's frame (st: along from the first end, across), inside distances (m, < 0 out)
export const FIELD_GLSL = `uniform vec4 uRwO;uniform vec4 uRwS;uniform vec4 uTx[${MAX_SEG}];uniform vec4 uRp;
vec2 stOf(vec2 p){vec2 q=p-uRwO.xy;return vec2(dot(q,uRwO.zw),dot(q,vec2(-uRwO.w,uRwO.z)));}
float inRw(vec2 s){return min(min(s.x,uRwS.x-s.x),uRwS.y-abs(s.y));}
float inRp(vec2 s){vec2 q=uRp.zw-abs(s-uRp.xy);return min(q.x,q.y);}
float inTx(vec2 s){float d=-1e4;for(int i=0;i<${MAX_SEG};i++){if(float(i)>=uRwS.w)break;vec4 g=uTx[i];vec2 a=s-g.xy,b=g.zw-g.xy;d=max(d,uRwS.z-length(a-b*clamp(dot(a,b)/dot(b,b),0.,1.)));}return d;}
`;
const VARY = "varying vec3 vHz;varying vec2 vPs;";

const TERRAIN = `{
vec2 w=vPs+uOrg;float fp,ld=lodOf(vPs,fp)-.6;
#ifdef LOW
vec4 nB=texture2D(uNz,mat2(.8,.6,-.6,.8)*w*.0057,-1.5),nA=vec4(.5),nC=nA;if(fp<3.)nC=mix(NZ(mat2(.6,-.8,.8,.6)*w,.067),nC,smoothstep(1.5,3.,fp));if(fp>1.)nA=mix(nA,NZ(w,.00041),smoothstep(1.,4.,fp));
#else
vec4 nB=NZ(mat2(.8,.6,-.6,.8)*w,.0057),nA,nC=vec4(.5);if(fp<8.)nC=NZ(mat2(.6,-.8,.8,.6)*w,.067);nA=NZ(w,.00041);
#endif
vec2 s=stOf(vPs);
vec3 c=diffuseColor.rgb;float lf=vFw,wet=0.;
if(lf>.004){
Land L;L.rp=L.rt=1e5;
if(fp<420.){L=landAt(w);float fade=1.-smoothstep(80.,420.,fp),eg=min(L.ed,L.ls);vec3 k;
if(L.kind<0)k=${v3(WOOD_COL)}*(.42+1.05*nB.a+.3*(nC.g-.5));
else{k=uKind[L.kind]*(.86+.28*B8(L.h,0))*(1.+.16*(nB.g-.5)+.2*(nC.g-.5));
#ifndef LOW
bool q=B8(L.h,1)<.5;float t=q?L.ab.x:L.ab.y,wd=16.+14.*B8(L.h,2),rw=uRow[L.kind],a=q?L.ab.y:L.ab.x;
k*=1.+.34*(textureLod(uNz,vec2(t*.021,a*.0004)+B8(L.h,3)*7.,clamp(ld-5.6,0.,8.)).g-.5);
k*=1.-.2*rw*lineA(abs(fract(t/wd)-.5)*wd,.5,fp)+.09*rw*sin(t*2.4)*(1.-smoothstep(.3,1.1,fp));
#endif
}
if(eg<11.+1.6*fp){float e=L.ed+(nC.r-.5)*2.+(nB.r-.5)*4.;
if(L.ek==0){k=mix(k,${v3(VERGE_COL)}*.86,lineA(e,8.,fp)*.8);k=mix(k,${v3(HEDGE_COL)}*(.5+.9*nB.a),lineA(e,3.6,fp));}
else if(L.ek==1){k=mix(k,${v3(VERGE_COL)},lineA(e,4.4,fp)*.8);k=mix(k,${v3(TRACK_COL)}*(.86+.28*nC.g),lineA(L.ed,1.5,fp)*.85);}
else k=mix(k,${v3(VERGE_COL)}*(.8+.3*nC.g),lineA(e,2.2,fp)*.8);
k=mix(k,${v3(VERGE_COL)}*(.8+.3*nC.g),lineA(L.ls+(nC.r-.5)*4.,3.,fp)*.8);
k=mix(k,${v3(GROUND_COL.field_avg)},.42*(1.-smoothstep(0.,1.6,eg/fp))*smoothstep(1.,4.,fp));}
if(L.tw<1.2){float a=(1.-smoothstep(.62,1.12,L.tw+.5*(nB.g-.5)));k=mix(k,mix(${v3(TOWN_COL)},${v3(VERGE_COL)},smoothstep(.42,.62,nC.b))*(.8+.4*nC.g),a*.85);}
c+=lf*fade*(k-${v3(GROUND_COL.field_avg)});}
float r=min(abs(w.y-(${LAND.river.z0}.))<${Math.ceil(LAND.river.s.reduce((a, q) => a + q[0], 0) + 300)}.?riverAt(w):1e5,lakeAt(w));
if(r<14.){c=mix(c,mix(${v3(VERGE_COL)}*.72,${v3(TRACK_COL)},.35+.4*nC.g),lf*clamp((9.+7.*(nB.g-.5)-r)/max(fp,4.)+.5,0.,1.)*.8);wet=lf*clamp(-r/fp+.5,0.,1.);}
float q1=smoothstep(.25,.6,lf);if(min(L.rt,L.rp)<9.+fp){
c=mix(c,${v3(VERGE_COL)}*(.85+.3*nC.g),max(lineA(L.rt,5.,fp),lineA(L.rp,8.5,fp))*q1*.7);
c=mix(c,${v3(TRACK_COL)}*(.86+.28*nC.g),lineA(L.rt,2.2,fp)*q1*.9);wet*=1.-lineA(L.rp,4.6,fp);
c=mix(c,${v3(ROAD_COL)}*(.92+.16*nC.g),lineA(L.rp,3.6,fp)*q1);}
}
vec2 o=abs(s-vec2(uRwS.x*.5,0.))-vec2(uRwS.x*.5,0.);float far=max(o.x,o.y);
if(far<1100.){
float near=1.-smoothstep(300.,1000.,far),g=(1.-lf)*near,rough=nB.g*.6+nC.g*.4;
c=mix(c,c*mix(vec3(.84,.88,.76),vec3(1.22,1.12,1.02),smoothstep(.3,.7,rough)),g);
float cut=clamp((74.-o.y+3.*(nC.g-.5))/3.+.5,0.,1.)*clamp((66.-o.x)/3.+.5,0.,1.)*(1.-lf);
float m=clamp((abs(fract(s.y/17.)-.5)*17.-4.25+(nC.g-.5))/max(fp,.7)+.5,0.,1.);
c=mix(c*mix(vec3(1.),vec3(1.12,1.03,.84),g*.8),c*mix(vec3(.9,.935,.88),vec3(1.07,1.075,1.),mix(m,.5,smoothstep(3.,12.,fp))),cut);
#ifndef LOW
if(fp<1.5){vec4 nD=NZ(s,.43),nE=NZ(mat2(.6,.8,-.8,.6)*s,.083),nF=NZ(s,1.9);
float h=(nD.r-.5)*.5+(nF.r-.5)*.5+(nF.a-.5)*.7+(nD.a-.5)*.55;
c*=1.+(1.-lf)*(h*(1.-.35*cut)+(nE.a-.5)*.3);c=mix(c,c*vec3(1.25,1.1,.8),(1.-lf)*smoothstep(.56,.8,nD.g*.5+nF.a*.5)*.55);
float e=max(max(inRw(s),inTx(s)),inRp(s))+(nE.g-.5)*1.3+(nD.g-.5)*.8;
if(e>-7.){vec3 dirt=${v3("#8d8369")}*(.7+.6*nD.g)*(1.+.5*(nF.r-.5));c=mix(c,dirt,clamp((e+.75)/max(fp,.5)+.5,0.,1.)*.82);
c=mix(c,mix(c,dirt,.45),smoothstep(-3.6,-.9,e)*(1.-lf));}}
#endif
}
#ifndef LOW
else if(fp<1.2){vec4 nD=NZ(s,.43);c*=1.+((nD.r-.5)*.4+(nD.a-.5)*.3)*(1.-smoothstep(.4,1.2,fp));}
#endif
c*=1.+.3*(nA.g-.5)+.12*(nB.b-.5);c=mix(c,c*vec3(1.14,1.,.82),clamp((nA.b-.45)*1.7,-.35,.6));c*=1.-.16*smoothstep(.5,.74,nA.r);
if(wet>0.){vec3 d=normalize(vHz);float f=.06+.94*pow(1.-clamp(-d.y,0.,1.),5.);vec3 r=reflect(d,normalize(vec3((nC.g-.5)*.16,1.,(nC.b-.5)*.16)));
vec3 sk=pow(mix(hazeSky(d),uZen,clamp(-d.y*1.6,0.,.75)),vec3(2.2));
c=mix(c,${v3(WATER_COL)}*(.8+.4*nB.g)*.8,wet);totalEmissiveRadiance+=wet*(sk*f*.85+uSunC*pow(max(dot(r,uSunD),0.),220.)*.9);}
diffuseColor.rgb=max(c,vec3(0.));
}`;

const PAVE = `{
vec2 s=stOf(vPs);float fp,ld=lodOf(s,fp),r=inRw(s),p=inRp(s);
vec4 nB=NZ(s,.024),nC=NZ(s,.33);
bool rw=r>=-.02&&uRwS.x>0.,rp=!rw&&p>=-.02;
vec3 c=rw?${v3("#787775")}:rp?${v3("#98948b")}:${v3("#7f7c76")};
c*=.88+.24*nB.g+.26*(nC.g-.5);
#ifndef LOW
if(fp<1.){vec4 nD=NZ(s,1.13),nF=NZ(mat2(.8,.6,-.6,.8)*s,2.9);
c*=1.+.5*(nD.r-.5)+.75*(nF.r-.5)+.28*(nF.a-.5);c+=vec3(.05,.048,.043)*smoothstep(.72,.95,nF.r*.6+nD.r*.45);}
float e=max(max(r,p),inTx(s));
#else
float e=rw?r:9.;
#endif
if(rw){float x=min(s.x,uRwS.x-s.x),tr=nB.g,a=abs(s.y),lane=floor(s.y/3.81+.5);
c*=.965+.07*B8(H2(int(lane),41),0);
c*=1.-.3*lineA(abs(fract(s.y/3.81+.5)-.5)*3.81+(nC.g-.5)*.05,.022,fp)*(.4+nB.g);
float j=s.x+(nB.b-.5)*2.+(nC.g-.5)*.12;c*=1.-.45*lineA(abs(fract(j/27.)-.5)*27.,.028,fp)*smoothstep(.4,.62,nB.a+.25*nC.a);
if(x>60.&&x<760.){tr=textureLod(uNz,vec2(s.x*.0061,s.y*.29),max(ld-3.6,0.)).g;float rub=smoothstep(60.,190.,x)*(1.-smoothstep(380.,760.,x))*(exp(-pow((a-1.5)/1.5,2.))+.55*exp(-pow((a-4.1)/1.6,2.)));
c*=1.-clamp(rub*smoothstep(.3,.66,tr+.16*nC.g)*.74,0.,.62);}
c*=1.-.13*exp(-pow((a-1.35)/1.1,2.))*(.5+tr);c*=1.-.1*smoothstep(3.,uRwS.y,a)*(nB.b-.2);
}else if(rp){vec2 g=abs(fract(s/6.1)-.5)*6.1;c*=1.-.4*max(lineA(3.05-g.x,.022,fp),lineA(3.05-g.y,.022,fp));c*=.94+.12*B8(H2(int(floor(s.x/6.1)),int(floor(s.y/6.1))),0);
c*=1.-.2*smoothstep(.64,.78,nB.a)*smoothstep(.45,.7,nC.g);}
else c*=1.-.35*lineA(abs(fract((s.x+s.y+(nB.b-.5)*4.)/31.)-.5)*31.,.03,fp)*smoothstep(.45,.6,nB.a);
c=mix(c,${v3("#857b65")}*(.75+.5*nC.g),(1.-smoothstep(.0,.6,e+(nC.g-.5)*1.1))*(rw?.25:.8));
diffuseColor.rgb=max(c,vec3(0.));
}`;

const PAINT = `{
vec2 s=stOf(vPs);float x=min(s.x,uRwS.x-s.x),a=abs(s.y),fp,ld=lodOf(s,fp);vec4 nC=NZ(s,.33);
float wear=.1*smoothstep(.5,.8,nC.g);
#ifndef LOW
vec4 nD=NZ(s,1.7);wear=.05+.5*smoothstep(.6,.78,nD.r*.62+nC.g*.38);diffuseColor.rgb*=.95+.1*nD.g;
#endif
if(x<760.&&x>90.)wear+=smoothstep(90.,200.,x)*(1.-smoothstep(380.,760.,x))*exp(-pow((a-1.5)/1.9,2.))*smoothstep(.35,.7,textureLod(uNz,vec2(s.x*.0061,s.y*.29),max(ld-3.6,0.)).g)*.5;
diffuseColor.rgb=mix(diffuseColor.rgb*(.93+.12*nC.b),${v3("#66666a")},clamp(wear,0.,.72));
}`;

export function createWorldGL({ quality = "high", noise }) {
  const low = quality === "low";
  const U = {
    uNz: { value: noise }, uOrg: { value: new THREE.Vector2() },
    uKind: { value: KINDS.map(([h]) => new THREE.Vector3(...hexLinear(h))) }, uRow: { value: KINDS.map((k) => k[1]) },
    uHzS: { value: new THREE.Vector3() }, uHzA: { value: new THREE.Vector3() }, uHzG: { value: new THREE.Vector3(1, 1, 1) }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uSunH: { value: new THREE.Vector2(0, 1) },
    uHzD: { value: 0 }, uZen: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Vector3() },
    uRwO: { value: new THREE.Vector4(1e7, 1e7, 1, 0) }, uRwS: { value: new THREE.Vector4() }, uRp: { value: new THREE.Vector4() },
    uTx: { value: Array.from({ length: MAX_SEG }, () => new THREE.Vector4()) },
  };
  // the haze on a material: the exp² fog by the true distance (three's own takes the depth, which thins toward the picture's sides),
  // mixed as three mixes it, in the colours of the screen
  function haze(sh, o = {}) {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${VARY}${o.vPars || ""}`)
      .replace("#include <fog_vertex>", "{vec4 wp=modelMatrix*vec4(transformed,1.);vPs=wp.xz;vHz=wp.xyz-cameraPosition;}")
      .replace("#include <begin_vertex>", o.vBegin || "#include <begin_vertex>").replace("#include <beginnormal_vertex>", o.vNormal || "#include <beginnormal_vertex>");
    if (o.vMain) sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + o.vMain);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\n${low ? "#define LOW\n" : ""}uniform sampler2D uNz;uniform vec2 uOrg;uniform vec3 uZen;uniform vec3 uSunC;${VARY}${HAZE_GLSL}${LINE_GLSL}${NOISE_GLSL}${o.fPars || ""}`)
      .replace("#include <fog_fragment>", "float hq=uHzD*uHzD*dot(vHz,vHz);if(hq>4e-4)gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeSky(vHz)*uHzG,1.-exp(-hq));");
    if (o.up) sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal=normalize(vNormal);");   // thin leaves: both sides lit as the ground is
    if (o.fColor) sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + o.fColor);
  }
  const solid = (p, key, o) => {
    const m = new THREE.MeshLambertMaterial(p);
    m.onBeforeCompile = (sh) => haze(sh, o); m.customProgramCacheKey = () => `birjis-${key}-${quality}`;
    return m;
  };
  return {
    U, low, solid,
    terrain: () => solid({ vertexColors: true }, "ground", { vPars: "attribute float fieldW;varying float vFw;", vMain: "vFw=fieldW;", fPars: `varying float vFw;uniform vec3 uKind[${KINDS.length}];uniform float uRow[${KINDS.length}];${LAND_GLSL}${FIELD_GLSL}`, fColor: TERRAIN }),
    pave: (p) => solid({ ...p }, "pave", { fPars: `${FIELD_GLSL}uint H2(int a,int b){uint h=uint(a)*374761393u+uint(b)*668265263u;h=(h^(h>>13u))*1274126177u;return h^(h>>16u);}\nfloat B8(uint h,int k){return float((h>>uint(k*8))&255u)/255.;}`, fColor: PAVE }),
    paint: (p) => solid({ ...p }, "paint", { fPars: FIELD_GLSL, fColor: PAINT }),
    setHaze({ sky, anti, ground, sun, density, zenith, sunColour }) {
      U.uHzS.value.fromArray(sky); U.uHzA.value.fromArray(anti); U.uHzG.value.fromArray(ground); U.uSunD.value.fromArray(sun); U.uSunH.value.set(sun[0], sun[2]).normalize(); U.uHzD.value = density;
      U.uZen.value.fromArray(zenith); U.uSunC.value.fromArray(sunColour);
    },
    setField(apt, origin) {
      const r = apt && (apt.runways || [])[0];
      if (!r) { U.uRwO.value.set(1e7, 1e7, 1, 0); U.uRwS.value.set(0, 0, 0, 0); return; }
      const L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), ux = (r.b[0] - r.a[0]) / L, uz = (r.b[1] - r.a[1]) / L;
      const st = (p) => { const x = p[0] - r.a[0], z = p[1] - r.a[1]; return [x * ux + z * uz, -x * uz + z * ux]; };
      const segs = (apt.taxiways || []).flatMap((t) => t.points.slice(1).map((p, i) => [...st(t.points[i]), ...st(p)])).slice(0, MAX_SEG);
      U.uRwO.value.set(r.a[0] - origin[0], r.a[1] - origin[2], ux, uz);
      U.uRwS.value.set(L, r.width_m / 2, ((apt.taxiways || [])[0] || { width_m: 0 }).width_m / 2, segs.length);
      segs.forEach((g, i) => U.uTx.value[i].fromArray(g));
      const rp = (apt.ramps || [])[0], q = rp ? rp.points.map(st) : null;
      if (q) { const s = q.map((p) => p[0]), t = q.map((p) => p[1]), s0 = Math.min(...s), s1 = Math.max(...s), t0 = Math.min(...t), t1 = Math.max(...t); U.uRp.value.set((s0 + s1) / 2, (t0 + t1) / 2, (s1 - s0) / 2, (t1 - t0) / 2); }
      else U.uRp.value.set(0, 0, -1e4, -1e4);
    },
  };
}
