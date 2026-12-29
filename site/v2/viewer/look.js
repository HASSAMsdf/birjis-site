// «الشكل الحقيقي»: the part chosen shown by itself, close, in the colours of the materials it is made of (bare metal, black paint, rubber, brass…).
// The other way to show it, amber in its place on the pale backdrop, is the viewers' own and is not touched by this file.
// One small scene of its own, drawn by the page's one renderer, so the aircraft behind it keeps its state. The same code runs in the app (three r128,
// bundled into 186g by tools/legacy/c172_gen.mjs) and in the /c172/ viewer (three r187): nothing here may use what r128 does not have.
// The colours are the usual ones of each kind of part, to teach by eye; another aircraft may wear others (docs/cessna-3d-decisions.md).
import * as THREE from "three";

const OLD = !(+THREE.REVISION >= 155), PIL = OLD ? 1 : Math.PI;   // before r155 a light's strength was given without the factor of pi
const lin = (hex) => { const c = new THREE.Color(hex); return +THREE.REVISION >= 152 ? c : c.convertSRGBToLinear(); };

// ---- the materials: [colour, roughness, metalness, grain (how strongly the surface is broken up), grain size (1 = coarse on the whole part)]
const KINDS = {
  steel: [0xb4b8bd, 0.3, 1, 0.35, 9], alu: [0xd3d6d9, 0.36, 1, 0.4, 7], cast: [0xb3b5b6, 0.6, 0.85, 0.5, 34], brass: [0xc79a4b, 0.3, 1, 0.3, 9], bronze: [0xa9784a, 0.38, 1, 0.4, 9],
  copper: [0xc9764a, 0.32, 1, 0.3, 9], stain: [0x8d7a69, 0.5, 0.9, 0.9, 5], prop: [0xb9bdc2, 0.34, 0.95, 0.4, 6],
  black: [0x1b1d20, 0.5, 0.25, 0.5, 22], rubber: [0x17181a, 0.86, 0, 0.6, 26], plastic: [0x23262a, 0.55, 0, 0.25, 26], grey: [0x5b6067, 0.6, 0.1, 0.4, 20],
  white: [0xcdd0d3, 0.42, 0, 0.15, 16], paint: [0xd2d6da, 0.34, 0, 0.1, 10], red: [0xb3161b, 0.4, 0, 0.2, 16], orange: [0xd9601a, 0.42, 0, 0.2, 16], green: [0x2f8f4e, 0.45, 0, 0.2, 16],
  cloth: [0x857a6e, 0.95, 0, 0.8, 40], belt: [0x3b3f45, 0.92, 0, 0.8, 40], paper: [0xd8c79c, 0.95, 0, 0.7, 34], liner: [0xa9abae, 0.92, 0, 0.4, 24], wire: [0xe9e7e0, 0.5, 0, 0.1, 16],
};
// the model's own material -> its kind here; a name that is not listed keeps the model's colour
const BASE = { metal: "steel", dark: "black", rubber: "rubber", prop: "prop", exhaust: "stain", paint: "paint", plate: "paint", pale: "white", liner: "liner", seat: "cloth", panel: "plastic", interior: "grey", control_red: "red", tip: "red" };
// the model paints some parts in the colour of their SYSTEM (a teaching colour: blue for controls, orange for oil…). Here each is given what it is made of
const SYSTEM = { structure: "alu", engine: "steel", oil: "cast", fuel: "cast", induction: "alu", ignition: "black", electrical: "black", instruments: "steel", cabin: "belt", gear: "steel", controls: "steel", prop: "prop", tail: "alu" };
const OF = {
  steel: "camshaft cam_lobe oil_sump_screen oil_cooler_bypass_valve valves intake_valve piston_rings injector_line engine_mount crankshaft connecting_rod disc_brake oil_filler_dipstick",
  alu: "oil_cooler fuel_tank fuel_vent_line fuel_reservoir_tank shimmy_damper brake_master_cylinder power_distribution_jbox alternate_air_door pushrod_tube intercylinder_baffle",
  brass: "fuel_injection_nozzle turnbuckle tank_outlet_screen", bronze: "valve_guide", copper: "plug_gasket starter_armature alternator_stator alternator_rotor alternator_brushes",
  stain: "exhaust_valve exhaust_riser", black: "starter_motor aux_fuel_pump alternator_control_unit", rubber: "alternator_belt", plastic: "standby_battery_controller", white: "oil_filter battery distributor_gear propeller_tip",
  paper: "induction_air_filter", grey: "air_box baggage_compartment", wire: "wire_harness", orange: "elt servo_fuel_diaphragm divider_diaphragm", green: "extinguisher_gauge", cast: "magnetos intake_pipe alternator_housing",
};
const KIND = {}; for (const [k, ids] of Object.entries(OF)) for (const id of ids.split(" ")) KIND[id] = k;
// what a part's plain metal is, where it is not steel
const METAL = {}; for (const [k, ids] of Object.entries({ bronze: "piston_pin_bushing rod_bearing main_bearing", copper: "bus_bar", cast: "crankcase accessory_housing cylinder_head brake_caliper servo_venturi",
  alu: "wheel_half data_plate door_hinge muffler_heat_shroud heat_shroud wing_attach_fitting strut_attach_fitting spinner_bulkhead tank_filler_neck flap_track belly_access_panel" })) for (const id of ids.split(" ")) METAL[id] = k;
// what is lit on the displays: the sky blue and the ground brown on the attitude pictures, the map on black with its water and the green arcs of the engine strip
const LIT = { pfd_screen: { sys_electrical: 0x2a78c8, sys_oil: 0x7d4e26, screen: 0x1c2228 }, standby_indicator: { sys_electrical: 0x2a78c8, sys_oil: 0x7d4e26 }, mfd_screen: { screen: 0x0b0e12, sys_electrical: 0x2459a6, sys_instruments: 0x36b35a } };
const lit = (part, name) => LIT[part] && LIT[part][name];
// the model draws these bolts dark so that they stand out on the sheet metal; they are plated steel
const PLATED = new Set("wing_attach_bolt strut_upper_bolt strut_lower_bolt strut_attach_fitting stabilizer_attach_bolt fin_attach_bolt elevator_stop_bolt rudder_stop_bolt propeller_bolt engine_mount_bolt oil_filter_adapter".split(" "));
export function kindOf(part, name) { return /^sys_/.test(name) || name === "tip" ? KIND[part] || (name === "tip" ? "red" : SYSTEM[name.slice(4)]) : name === "metal" ? METAL[part] || "steel" : name === "dark" && PLATED.has(part) ? "steel" : BASE[name] || null; }

// ---- what the pixels of a part are worked out from, besides the page's own three.js material:
// a fine break-up of the surface, from the place on the part (the shapes carry no texture coordinates), so the reflection is not that of a perfect mirror;
// and what of the room and of the lamp each spot sees (deep corners are darker, the lamp's shadow is soft): SKY directions round the part and KEY ones about the lamp,
// each with a small depth picture of the part seen from there, all on one sheet made once for a part
const SKY = 24, KEY = 6, ALL = SKY + KEY, COL = 6, ROW = 5, TILE = 320;
const DIRS = []; let LAMP = null;
function aim() {   // made with the first look, never while the file is read: the page must open even when three.js did not arrive
  if (LAMP) return; LAMP = new THREE.Vector3(2.2, 4.2, 2.6).normalize();
  for (let i = 0; i < SKY; i++) { const y = 1 - (2 * i + 1) / SKY, r = Math.sqrt(1 - y * y), a = i * 2.399963; DIRS.push(new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a))); }
  for (let i = 0; i < KEY; i++) { const a = i * 2.399963, r = 0.2 * Math.sqrt((i + 0.5) / KEY), x = new THREE.Vector3(0, 1, 0).cross(LAMP).normalize(), y = LAMP.clone().cross(x); DIRS.push(LAMP.clone().addScaledVector(x, r * Math.cos(a)).addScaledVector(y, r * Math.sin(a)).normalize()); }
}
const basis = (L, X, Y) => { X.set(Math.abs(L.y) < 0.9 ? 0 : 1, Math.abs(L.y) < 0.9 ? 1 : 0, 0).cross(L).normalize(); Y.crossVectors(L, X); };
const SEEN = `uniform sampler2D lkMap; uniform vec3 lkDir[${ALL}];
float lkD(vec2 o, vec2 t, float z, float b, float g){ vec2 uv=(o+clamp(t,vec2(0.5),vec2(${TILE}.0-0.5)))/vec2(${COL * TILE}.0,${ROW * TILE}.0); float d=z-unpackRGBAToDepth(texture2D(lkMap,uv)); return smoothstep(b,b*2.2,d)*exp(-d*g); }
float lkSees(int i, vec3 p, vec3 L, float b, float g){ vec3 X=normalize(cross(abs(L.y)<0.9?vec3(0.,1.,0.):vec3(1.,0.,0.),L)), Y=cross(L,X); float fi=float(i);
 vec2 q=vec2(dot(p,X),dot(p,Y))/1.06; if(abs(q.x)>0.995||abs(q.y)>0.995) return 1.0; vec2 t=(q*0.5+0.5)*${TILE}.0-0.5, f=fract(t), o=vec2(mod(fi,${COL}.0),floor(fi/${COL}.0))*${TILE}.0; t=floor(t)+0.5; float z=(1.5-dot(p,L))/3.0;
 return 1.0-mix(mix(lkD(o,t,z,b,g),lkD(o,t+vec2(1.,0.),z,b,g),f.x),mix(lkD(o,t+vec2(0.,1.),z,b,g),lkD(o,t+vec2(1.,1.),z,b,g),f.x),f.y); }
vec2 lkLight(vec3 p, vec3 n, float g){ float s=0.0,w=0.0001,k=0.0; vec3 q=p+n*0.01;
 for(int i=0;i<${ALL};i++){ vec3 L=lkDir[i]; float c=dot(n,L); if(c>0.06){ float b=0.0022+0.0022*min(5.0,sqrt(1.0-min(1.0,c*c))/c); if(i<${SKY}){ w+=c; s+=c*lkSees(i,q,L,b,g); } else k+=lkSees(i,q,L,b,0.0); } } return vec2(s/w,k/${KEY}.0); }`;
const NOISE = `float lkH(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float lkN(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.0-2.0*f); return mix(mix(mix(lkH(i),lkH(i+vec3(1,0,0)),f.x),mix(lkH(i+vec3(0,1,0)),lkH(i+vec3(1,1,0)),f.x),f.y),mix(mix(lkH(i+vec3(0,0,1)),lkH(i+vec3(1,0,1)),f.x),mix(lkH(i+vec3(0,1,1)),lkH(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
const U = { lkMap: { value: null }, lkDir: { value: DIRS } };
function skin(m, k, f) {
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); const v = "varying vec3 lkP; varying vec3 lkM;", rep = (t, a, b) => { if (!t.includes(a)) throw new Error("look: no " + a); return t.replace(a, a + "\n" + b); };
    s.vertexShader = rep(rep(s.vertexShader, "#include <common>", v), "#include <begin_vertex>", "lkP=position; lkM=normal;"); let g = s.fragmentShader; if (!g.includes("#include <packing>")) g = rep(g, "#include <common>", "#include <packing>");
    g = rep(g, "#include <packing>", v + "\n" + SEEN + "\n" + NOISE);
    if (k) g = rep(g, "#include <roughnessmap_fragment>", `float lkA=lkN(lkP*${(f * 4).toFixed(1)})*0.6+lkN(lkP*${(f * 11).toFixed(1)})*0.4; roughnessFactor=clamp(roughnessFactor+(lkA-0.5)*${(k * 0.34).toFixed(3)},0.05,1.0); diffuseColor.rgb*=1.0+(lkA-0.5)*${(k * 0.2).toFixed(3)};`);
    s.fragmentShader = rep(g, "#include <lights_fragment_end>", "vec2 lkS=lkLight(lkP,normalize(lkM)*(gl_FrontFacing?1.0:-1.0),3.0); reflectedLight.directDiffuse*=lkS.y; reflectedLight.directSpecular*=lkS.y; reflectedLight.indirectDiffuse*=lkS.x; reflectedLight.indirectSpecular*=mix(0.12,1.0,lkS.x);"); };
  m.customProgramCacheKey = () => "look" + k + "|" + f;
}
function dress(part, src) {
  const n = src.name || "";
  if (n === "glass") { const m = new THREE.MeshPhysicalMaterial({ color: lin(0x7f97a6), roughness: 0.04, metalness: 0, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }); return m; }
  const on = lit(part, n); if (on) return new THREE.MeshStandardMaterial({ color: lin(on).multiplyScalar(0.12), roughness: 0.16, metalness: 0, emissive: lin(on), emissiveIntensity: 1, side: THREE.DoubleSide });
  const kind = kindOf(part, n), q = kind && KINDS[kind];
  const o = q ? { color: lin(q[0]), roughness: q[1], metalness: q[2] } : { color: src.color.clone(), roughness: src.roughness, metalness: src.metalness };
  o.side = THREE.DoubleSide;
  if (/^stripe/.test(n) || kind === "paint") Object.assign(o, { clearcoat: 0.8, clearcoatRoughness: 0.12 });
  if (kind === "paint") o.color = src.color.clone().multiplyScalar(0.72);   // the paint the user chose for the aircraft
  const m = o.clearcoat ? new THREE.MeshPhysicalMaterial(o) : new THREE.MeshStandardMaterial(o);
  if (src.emissive && src.emissive.getHex()) { m.emissive.copy(src.emissive); m.emissiveIntensity = /^light/.test(n) ? 0.35 : src.emissiveIntensity; }
  skin(m, q ? q[3] : 0, q ? q[4] : 1);
  return m;
}

// ---- the photo studio round the part: a pale room, one wide soft lamp overhead, a tall one on each side and dark flags between them (metal is seen by what it mirrors)
function room() {
  const s = new THREE.Scene(), wall = new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true }), g = new THREE.SphereGeometry(20, 32, 24), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20, v = y < -0.15 ? 0.42 + 0.2 * (y + 1) : y < 0.12 ? 0.16 : 0.34 + 0.3 * y; c[i * 3] = v; c[i * 3 + 1] = v * 1.01; c[i * 3 + 2] = v * 1.05; }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, wall));
  const lamp = (w, h, x, y, z, k, tint = [1, 1, 1]) => { const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); m.color.setRGB(k * tint[0], k * tint[1], k * tint[2]); const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.lookAt(0, 0, 0); s.add(q); };
  lamp(16, 9, 0, 14, 2, 6, [1, 0.99, 0.97]); lamp(4, 13, 14, 4, 6, 5, [1, 0.97, 0.92]); lamp(3, 13, -14, 3, -5, 4, [0.9, 0.95, 1]); lamp(9, 3, -3, 5, 15, 2.4); lamp(9, 3, 4, 5, -15, 2.4);
  for (const [x, z] of [[9, -11], [-10, 10]]) lamp(3, 14, x, 2, z, 0.02);
  return s;
}
// ---- rounder shapes: the aircraft's model is kept light, so a wheel has few sides. Close by, the faces that bend gently into each other are shaded as one curved surface, and
// each triangle is split in four with the new points moved out onto that curve (an edge moves the same for the two faces that share it, so nothing opens). Sharp edges stay sharp
const BEND = Math.cos((39 * Math.PI) / 180), SIDES = Math.cos((53 * Math.PI) / 180), at = (x, y, z) => (Math.round((x + 2) * 8192) * 65536 + Math.round((y + 2) * 8192)) * 65536 + Math.round((z + 2) * 8192);
const same = (n, i, j) => n[i] * n[j] + n[i + 1] * n[j + 1] + n[i + 2] * n[j + 2] > 0.99;   // the model gave the two faces one normal at this corner: a rounded shape, though it has few sides (seven at least: a nut has six and stays a nut)
function curve(P, own) { const n = P.length / 9, F = new Float32Array(n * 3), A = new Float32Array(n), ids = new Int32Array(n * 3), K = new Map(), of = [];
  for (let t = 0; t < n; t++) { const i = t * 9, ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1e-12; F[t * 3] = x / l; F[t * 3 + 1] = y / l; F[t * 3 + 2] = z / l; A[t] = l;
    for (let c = 0; c < 3; c++) { const k = at(P[i + c * 3], P[i + c * 3 + 1], P[i + c * 3 + 2]); let v = K.get(k); if (v === undefined) { K.set(k, (v = of.length)); of.push([]); } ids[t * 3 + c] = v; of[v].push(t); } }
  const N = new Float32Array(n * 9);
  for (let t = 0; t < n; t++) for (let c = 0; c < 3; c++) { let x = 0, y = 0, z = 0; const a = F[t * 3], b = F[t * 3 + 1], d = F[t * 3 + 2]; const h = own && (t * 3 + c) * 3; for (const u of of[ids[t * 3 + c]]) if (F[u * 3] * a + F[u * 3 + 1] * b + F[u * 3 + 2] * d > BEND || (own && F[u * 3] * a + F[u * 3 + 1] * b + F[u * 3 + 2] * d > SIDES && same(own, h, u * 9 + (ids[u * 3] === ids[t * 3 + c] ? 0 : ids[u * 3 + 1] === ids[t * 3 + c] ? 3 : 6)))) { const w = A[u]; x += F[u * 3] * w; y += F[u * 3 + 1] * w; z += F[u * 3 + 2] * w; } const l = Math.hypot(x, y, z) || 1, o = (t * 3 + c) * 3; N[o] = x / l; N[o + 1] = y / l; N[o + 2] = z / l; }
  return { N, ids, n: of.length }; }
function split(P, own) { const { N, ids, n: V } = curve(P, own), n = P.length / 9, E = new Map(), out = new Float32Array(P.length * 4), m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const edge = (t, c) => { const a = ids[t * 3 + c], b = ids[t * 3 + ((c + 1) % 3)]; return a < b ? a * V + b : b * V + a; };
  for (let t = 0; t < n; t++) for (let c = 0; c < 3; c++) { const i = (t * 3 + c) * 3, j = (t * 3 + ((c + 1) % 3)) * 3, hx = (P[j] - P[i]) / 2, hy = (P[j + 1] - P[i + 1]) / 2, hz = (P[j + 2] - P[i + 2]) / 2, u = -(hx * N[i] + hy * N[i + 1] + hz * N[i + 2]) / 4, w = (hx * N[j] + hy * N[j + 1] + hz * N[j + 2]) / 4;
    const d = [u * N[i] + w * N[j], u * N[i + 1] + w * N[j + 1], u * N[i + 2] + w * N[j + 2]], s = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], k = edge(t, c), e = E.get(k); if (!e || s > e[3]) E.set(k, [d[0], d[1], d[2], s]); }
  let o = 0; const put = (a) => { out[o++] = a[0]; out[o++] = a[1]; out[o++] = a[2]; };
  for (let t = 0; t < n; t++) { const i = t * 9, v = [0, 1, 2].map((c) => [P[i + c * 3], P[i + c * 3 + 1], P[i + c * 3 + 2]]); for (let c = 0; c < 3; c++) { const e = E.get(edge(t, c)), b = v[(c + 1) % 3]; for (let q = 0; q < 3; q++) m[c][q] = (v[c][q] + b[q]) / 2 + e[q]; }
    put(v[0]); put(m[0]); put(m[2]); put(m[0]); put(v[1]); put(m[1]); put(m[2]); put(m[1]); put(v[2]); put(m[0]); put(m[1]); put(m[2]); }
  return out; }
// a part there are several of (the spark plugs, the cylinders, the turnbuckles) is shown as ONE of them, big enough to be seen: the triangles that hang together, then the
// bodies that touch or nearly touch; when they fall into groups far smaller than the whole, the group with the most in it is kept
function piece(all, total) { const V = new Map(), up = [], find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, T = [], q = 60000 / total;
  all.forEach(([p, , , , use], a) => { for (const i of use) { let r = -1; for (let c = 0; c < 9; c += 3) { const k = (Math.round(p[i + c] * q) * 131072 + Math.round(p[i + c + 1] * q)) * 131072 + Math.round(p[i + c + 2] * q); let v = V.get(k); if (v === undefined) { v = up.length; up.push(v); V.set(k, v); } v = find(v); if (r < 0) r = v; else if (v !== r) up[v] = r; } T.push([a, i, r]); } });
  const S = new Map(); for (const t of T) { const r = find(t[2]); let s = S.get(r); if (!s) S.set(r, (s = { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], t: [] })); s.t.push(t); const p = all[t[0]][0]; for (let c = 0; c < 9; c++) { const x = p[t[1] + c], d = c % 3; if (x < s.lo[d]) s.lo[d] = x; if (x > s.hi[d]) s.hi[d] = x; } }
  let G = [...S.values()]; if (G.length < 2 || G.length > 1500) return null; const near = total * 0.012;
  for (let again = true; again; ) { again = false; for (let i = 0; i < G.length; i++) for (let j = G.length - 1; j > i; j--) { const a = G[i], b = G[j]; if (a.lo.every((x, d) => x - near <= b.hi[d] && b.lo[d] - near <= a.hi[d])) { for (let d = 0; d < 3; d++) { a.lo[d] = Math.min(a.lo[d], b.lo[d]); a.hi[d] = Math.max(a.hi[d], b.hi[d]); } for (const t of b.t) a.t.push(t); G.splice(j, 1); again = true; } } }
  if (G.length < 2) return null; const dg = (g) => Math.hypot(...g.hi.map((x, d) => x - g.lo[d])); 
  const big = G.reduce((a, b) => (dg(b) > dg(a) ? b : a)); if (dg(big) > total * 0.5) {   // one main body: a speck far away from it (a small inlet on the skin that counts as the panel's) would only make the picture small
    const keep = G.filter((g) => dg(g) > total * 0.08 || g.lo.every((x, d) => x - total * 0.1 <= big.hi[d] && big.lo[d] - total * 0.1 <= g.hi[d])); return keep.length < G.length ? keep.flatMap((g) => g.t) : null; }
  G.sort((a, b) => b.t.length - a.t.length || dg(b) - dg(a)); return G[0].t; }
// what is looked at from one side only is first shown from there: the propeller from the front, what the pilot faces from the seats
const FRONT = new Set("propeller spinner propeller_tip cooling_air_inlet landing_taxi_lights extinguisher_gauge alternator_tension_arm seats_rails pilot_seat front_passenger_seat headrest".split(" "));
const LEFT = new Set(["external_power_receptacle"]);   // a panel in the left side of the cowl: from outside
const SEAT = new Set(("instrument_panel g1000_displays_gi275 pfd_screen mfd_screen audio_panel standby_indicator circuit_breaker_panel circuit_breaker light_switches master_avionics_switches ignition_switch throttle_control mixture_control " +
  "flap_switch_indicator trim_wheel_indicator center_pedestal cabin_heat_air_controls elt_remote_switch pitot_heat_switch fuel_pump_switch parking_brake_handle alternate_static_knob dimmer_knobs hour_meter magnetic_compass fuel_shutoff_knob headset_jacks " +
  "power_outlet control_wheel control_column ap_disconnect ptt_switch electric_trim_switch friction_lock rudder_pedals toe_brake standby_battery_switch data_plate").split(" "));
const TAN = Math.tan((28 * Math.PI) / 360);

// ren: the page's renderer; blob: draws nothing itself, render() does. The page calls set() with the meshes of a part (in one common frame, metres, y up), then render() for each picture
// the displays: the part itself is only the board behind them, so what is mounted on it is shown with it, all of it (a part's inside pieces are otherwise left out, and of several alike one is shown)
const WHOLE = new Set(["g1000_displays_gi275"]);
export function makeLook(ren) {
  aim();
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.02, 60), body = new THREE.Group(); scene.add(body);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x9aa3ad, 0.16 * PIL), sun = new THREE.DirectionalLight(0xfffaf2, 0.95 * PIL); sun.position.copy(LAMP); scene.add(hemi, sun, sun.target);
  // the backdrop, light where the part stands and a little darker to the corners, and the table under it, which shows only the part's shadow. Both give the colour of the screen itself
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: "varying vec2 q; void main(){ q=position.xy; gl_Position=vec4(position.xy,1.0,1.0); }",
    fragmentShader: "varying vec2 q; void main(){ float r=length(q-vec2(0.0,0.08)); vec3 c=mix(vec3(0.965,0.972,0.98),vec3(0.79,0.82,0.855),smoothstep(0.15,1.5,r)); gl_FragColor=vec4(c+(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(0.0671,0.00584))))-0.5)/255.0,1.0); }" })); back.renderOrder = -9; back.frustumCulled = false;
  const FL = 256, FR = 2.4, under = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { ...U, lkY: { value: 0 } }, vertexShader: `uniform float lkY; varying vec3 lkP; void main(){ lkP=vec3(position.x*${FR},lkY,position.y*${FR}); gl_Position=vec4(position.xy,0.0,1.0); }`,
    fragmentShader: "#include <common>\n#include <packing>\nvarying vec3 lkP;\n" + SEEN + "\nvoid main(){ vec2 s=lkLight(lkP,vec3(0.0,1.0,0.0),12.0); gl_FragColor=vec4(1.0-s.x,1.0-s.y,0.0,1.0); }" })); under.frustumCulled = false;
  const table = new THREE.Mesh(new THREE.PlaneGeometry(FR * 2, FR * 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { lkFloor: { value: null } }, vertexShader: "varying vec2 q; void main(){ q=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: `uniform sampler2D lkFloor; varying vec2 q; void main(){ vec2 s=vec2(0.0), u=q/${(FR * 2).toFixed(1)}+0.5; float w=0.0; for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++){ float k=exp(-float(i*i+j*j)*0.28); s+=k*texture2D(lkFloor,u+vec2(float(i),float(j))*${(1.6 / FL).toFixed(5)}).rg; w+=k; } s/=w; gl_FragColor=vec4(0.13,0.16,0.2,(s.x*0.85+s.y*0.2)*(1.0-smoothstep(1.3,2.3,length(q)))); }` })); const ground = new THREE.Scene(); ground.add(under); let floor = null; scene.add(back, table);
  // the depth pictures: the part alone, seen from each direction, side by side on one sheet
  const eye = new THREE.OrthographicCamera(-1.06, 1.06, 1.06, -1.06, 0, 3), flat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), dark = new THREE.Scene(); let sheet = null; flat.blending = THREE.NoBlending;
  function look0() { if (!sheet) { sheet = new THREE.WebGLRenderTarget(TILE * COL, TILE * ROW, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: false }); if (sheet.texture.generateMipmaps) sheet.texture.generateMipmaps = false; }
    const was = ren.getRenderTarget(), ac = ren.autoClear, cc = ren.getClearColor(new THREE.Color()), ca = ren.getClearAlpha(), Q = new THREE.Vector3(), W = new THREE.Vector3(), M4 = new THREE.Matrix4(); ren.autoClear = true; ren.setClearColor(0xffffff, 1); dark.overrideMaterial = flat; dark.add(body); for (const o of body.children) o.visible = !o.material.transparent; sheet.scissorTest = true;
    try { DIRS.forEach((L, i) => { basis(L, Q, W); eye.quaternion.setFromRotationMatrix(M4.makeBasis(Q, W, L)); eye.position.copy(L).multiplyScalar(1.5); eye.updateMatrixWorld(true); const x = (i % COL) * TILE, y = Math.floor(i / COL) * TILE; sheet.viewport.set(x, y, TILE, TILE); sheet.scissor.set(x, y, TILE, TILE); ren.setRenderTarget(sheet); ren.render(dark, eye); }); }
    finally { scene.add(body); for (const o of body.children) o.visible = true; ren.setRenderTarget(was); ren.autoClear = ac; ren.setClearColor(cc, ca); } U.lkMap.value = sheet.texture;
    if (!floor) { floor = new THREE.WebGLRenderTarget(FL, FL, { depthBuffer: false, stencilBuffer: false }); if (floor.texture.generateMipmaps) floor.texture.generateMipmaps = false; } under.material.uniforms.lkY.value = table.position.y; try { ren.setRenderTarget(floor); ren.render(ground, eye); } finally { ren.setRenderTarget(was); } table.material.uniforms.lkFloor.value = floor.texture; }
  let env = null, pts = [], id = null, th = 0, ph = 1.1, zoom = 1, fresh = true, tris = 0, home = [0, 1.1];

  // the triangles of the part in one frame, centred, its half diagonal = 1. A part made twice, left and right (the wheels, the struts), is shown once: its right-hand piece
  function set(part, list, across = 0) {
    if (part === id) return; clear(); id = part; const me = String(part).split("|")[0].replace(/^c7_/, ""), all3 = WHOLE.has(me), bag = new Map(), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let L = 0, R = 0, near = 1e9, far = 0; const all = [];
    for (const [geo, mat4, src, own] of list) { const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, n = P.count, p = new Float32Array(n * 3), q = new Float32Array(n * 3), flip = mat4.determinant() < 0; nm.getNormalMatrix(mat4);
      for (let i = 0; i < n; i++) { const j = flip && i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i; v.fromBufferAttribute(P, j).applyMatrix4(mat4).toArray(p, i * 3); v.fromBufferAttribute(N, j).applyMatrix3(nm).normalize().toArray(q, i * 3); }
      for (let t = 0; t < n; t += 3) { const s = (p[t * 3 + across] + p[t * 3 + 3 + across] + p[t * 3 + 6 + across]) / 3; s < 0 ? L++ : R++; near = Math.min(near, Math.abs(s)); far = Math.max(far, Math.abs(s)); }
      all.push([p, q, src, own]); if (g !== geo) g.dispose(); }
    const half = !all3 && L && R && near > far * 0.22;   // both sides, and nothing between them
    const box = new THREE.Box3(), keep = [];
    for (const [p, q, src, own] of all) { const n = p.length / 9, use = []; for (let t = 0; t < n; t++) { const i = t * 9; if (half && p[i + across] + p[i + 3 + across] + p[i + 6 + across] < 0) continue; use.push(i); for (let k = 0; k < 9; k += 3) box.expandByPoint(v.set(p[i + k], p[i + k + 1], p[i + k + 2])); }
      if (use.length) keep.push([p, q, src, own, use]); }
    if (!keep.length) { id = null; return; }
    const one = all3 ? null : piece(keep, box.getSize(v).length()); if (one) { for (const k of keep) k[4] = []; box.makeEmpty(); for (const [a, i] of one) { keep[a][4].push(i); const p = keep[a][0]; for (let c = 0; c < 9; c += 3) box.expandByPoint(v.set(p[i + c], p[i + c + 1], p[i + c + 2])); } }
    const mid = box.getCenter(new THREE.Vector3()), k = 2 / Math.max(1e-6, box.getSize(v).length()), base = (box.min.y - mid.y) * k; tris = 0;
    for (const [p, q, src, own, use] of keep) { if (!use.length) continue; const key = (lit(own, src.name || "") || kindOf(own, src.name || "")) + "|" + (src.name || "") + "|" + src.color.getHex(); let e = bag.get(key); if (!e) bag.set(key, (e = { m: dress(own, src), P: [], N: [] })); for (const i of use) for (let j = 0; j < 9; j++) { e.P.push((p[i + j] - mid.getComponent(j % 3)) * k); e.N.push(q[i + j]); } tris += use.length; }
    const S = [], times = tris <= 2500 ? 2 : tris <= 12000 ? 1 : 0; for (const e of bag.values()) { let P = new Float32Array(e.P); S.push(P); for (let i = 0; i < times; i++) P = split(P, i ? null : e.N); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(curve(P, times ? null : e.N).N, 3)); body.add(new THREE.Mesh(g, e.m)); }
    table.position.y = base - 0.004;
    // the outermost points in many directions stand for the whole shape when the picture is framed
    const D = [], out = new Map(); for (let i = 0; i < 90; i++) { const y = 1 - (2 * i + 1) / 90, r = Math.sqrt(1 - y * y), a = i * 2.399963; D.push([r * Math.cos(a), y, r * Math.sin(a), -1e9, 0, 0, 0]); }
    for (const P of S) for (let i = 0; i < P.length; i += 3) for (const d of D) { const s = P[i] * d[0] + P[i + 1] * d[1] + P[i + 2] * d[2]; if (s > d[3]) { d[3] = s; d[4] = P[i]; d[5] = P[i + 1]; d[6] = P[i + 2]; } }
    for (const d of D) out.set(d.slice(4).map((x) => x.toFixed(4)).join(), new THREE.Vector3(d[4], d[5], d[6])); pts = [...out.values()];
    const nose = across === 0 ? Math.PI : Math.PI / 2; home = best(S, FRONT.has(me) ? nose : SEAT.has(me) ? nose + Math.PI : LEFT.has(me) ? nose + Math.PI / 2 : null); [th, ph] = home; zoom = 1; fresh = true;
  }
  const dir = (a, b, o) => o.set(Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a));
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  // how far the camera stands from the part's middle for the whole of it to fit, and how much it looks to the side to have it in the middle of the picture
  function fit(a, b, aspect, fx = 1, fy = 1) { dir(a, b, Z); X.crossVectors(UP, Z).normalize(); Y.crossVectors(Z, X); const ty = TAN * 0.86 * fy, tx = TAN * aspect * 0.86 * fx; let l = -9, r = -9, u = -9, d = -9;   // each side of the picture gives its own least distance
    for (const p of pts) { const x = p.dot(X), y = p.dot(Y), z = p.dot(Z); r = Math.max(r, x + tx * z); l = Math.max(l, -x + tx * z); u = Math.max(u, y + ty * z); d = Math.max(d, -y + ty * z); }
    return [Math.max((r + l) / (2 * tx), (u + d) / (2 * ty)), (r - l) / 2, (u - d) / 2]; }
  // the side it is first seen from: where most of it can be seen, a little from above
  function best(S, from) { const T = []; let n = 0; for (const P of S) n += P.length / 9; const every = Math.max(1, Math.floor(n / 1500)); let c = 0;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), e = new THREE.Vector3(); for (const P of S) for (let i = 0; i < P.length; i += 9) if (c++ % every === 0) { a.fromArray(P, i); b.fromArray(P, i + 3).sub(a); e.fromArray(P, i + 6).sub(a); T.push(b.clone().cross(e)); }
    let len = 0; Z.set(0, 0, 0); for (const p of pts) if (p.length() > len) { len = p.length(); Z.copy(p); } Z.normalize(); let wide = 0; for (const p of pts) wide = Math.max(wide, Math.sqrt(Math.max(0, p.lengthSq() - p.dot(Z) ** 2))); const thin = wide < len * 0.3, slim = thin ? 1.4 : 0.6, axis = Z.clone();   // a long thin part is looked at along its length, so that it fills the picture, but never from its very end
    let top = -1, r = [0.7, 1.1]; for (const q of [1.12, 0.8]) for (let i = 0; i < 16; i++) { const t = (i * Math.PI) / 8 + 0.35; if (from !== null && Math.cos(t - from) < 0.75) continue; const [D] = fit(t, q, cam.aspect || 1); dir(t, q, Z); if (thin && Math.abs(Z.dot(axis)) > 0.86) continue; let s = 0; for (const x of T) s += Math.abs(x.dot(Z)); s *= (q > 1 ? 1.12 : 1) / Math.pow(D, slim); if (s > top) { top = s; r = [t, q]; } } return r; }
  function clear() { for (const o of [...body.children]) { body.remove(o); o.geometry.dispose(); o.material.dispose(); } pts = []; id = null; }
  // pad: what lies over the picture's edges (the two buttons, the tool bar, an open card), in pixels: [top, right, bottom, left]. The part is framed in what is left between them
  function render(w, h, pad = [0, 0, 0, 0]) {
    if (!id) return false;
    if (!env) { const pm = new THREE.PMREMGenerator(ren); env = pm.fromScene(room(), 0.012); pm.dispose(); }
    if (fresh) { for (const o of body.children) { o.material.envMap = env.texture; o.material.envMapIntensity = 0.95; } look0(); fresh = false; }
    cam.aspect = w / h; if (pad.some(Boolean)) cam.setViewOffset(w, h, (pad[1] - pad[3]) / 2, (pad[2] - pad[0]) / 2, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); const [D, sx, sy] = fit(th, ph, cam.aspect, Math.max(0.18, 1 - (pad[1] + pad[3]) / w), Math.max(0.18, 1 - (pad[0] + pad[2]) / h)); dir(th, ph, Z); cam.position.copy(Z).multiplyScalar(Math.max(0.3, D * zoom)).addScaledVector(X, sx).addScaledVector(Y, sy); cam.up.copy(UP); cam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); cam.updateMatrixWorld(true);
    table.visible = ph < 1.52;
    const was = [ren.toneMapping, ren.toneMappingExposure]; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 0.92;
    try { ren.render(scene, cam); } finally { [ren.toneMapping, ren.toneMappingExposure] = was; }
    return true;
  }
  return { set, render, clear, turn(dx, dy) { th -= dx * 0.009; ph = Math.max(0.12, Math.min(2.9, ph - dy * 0.009)); }, by(k) { zoom = Math.max(0.3, Math.min(1.8, zoom * k)); }, spin(a) { th += a; }, reset() { [th, ph] = home; zoom = 1; }, face(a, b) { th = a; ph = b; },
    lost() { env = sheet = floor = null; fresh = true; }, dispose() { clear(); for (const t of [env, sheet, floor]) if (t) t.dispose(); env = sheet = floor = null; }, get part() { return id; }, get tris() { return tris; }, state: () => ({ part: id, th, ph, zoom, tris, meshes: body.children.length }), scene, cam };
}
makeLook.whole = (id) => WHOLE.has(id);
