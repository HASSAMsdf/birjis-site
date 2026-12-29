// The look of the cabin: how its surfaces take the light, and the light itself (cabin3d.js, cockpit3d.js; main.js sets the time and the sun).
//
//   const mats = createMats({ cabin, level: "high" | "low", wing, MT, TX, G })
//   mats.cabin, mats.glass      the materials of the soft geometry (softgeo.js) and of the windows
//   mats.part(name, material)   a control's plain material → the one to use (same maps, colours and shader hooks); low keeps it plain. One
//                               that is already a standard material keeps its own roughness and only takes the cabin's light
//   mats.panel(tex)             a panel face painted by layout.js: soft shade under the hood and round the bezels (mats.bezels(rects))
//   mats.screen(material)       a display's glass: a faint reflection of the side windows, never over 1.2 % of white (high only)
//   mats.lights(group)          the cabin's own two lights: "cockpit-ambient", "cockpit-sun"
//   mats.setRenderer(renderer)  the small environment for reflections needs it (high only)
//   mats.setTime("day" | "dusk" | "night")   world.js TIMES: the same sky, sun and ground light as outside
//   mats.sun(kin) → true when the sun moved enough in the cabin to draw again (one cheap call a frame)
//   mats.shadow(on), mats.stale()   the cabin's shadow map on or off; what casts it moved
//   mats.casts(mesh)   this mesh casts a shadow
//
// The light in the cabin. Three plain things, the same for every surface and every lane's parts, because all are read from the place in
// the cockpit frame, not from the vertices:
//   - the sky through the windows: a few dozen rays from each point of a coarse grid (bake) tell how much of the sky and the lit ground is seen
//     from there and from which side; a 3D texture holds it, so the footwell, the back of the seats and the room under the hood are dark;
//   - the sun through the windows: from the point towards the sun, does the line leave through a window (the wing over the cabin stops it)?
//     Worked out per pixel, so the patches of sun wander over the seats as the aircraft turns, at no cost of a pass;
//   - on "high" a small shadow map of the furniture, drawn again only when the sun moved by SHADOW_DEG in the cabin.
import * as THREE from "three";
import { TIMES } from "./world.js";
import { cockpitAxesToWorld } from "./world_frame.js";
import { glareSurface, RIM } from "./glare.js";

const D2R = Math.PI / 180;
// UI constants: the light's strength by the time of day [sky and ground through the windows, sun, reflections, display glass]: dim enough at
// night that the airfield lights and the displays stand out, light enough that the controls stay readable (ق164)
export const CABIN_LIGHT = { day: [4.1, 2.8, 0.9, 1], dusk: [2.6, 1.5, 0.6, 0.6], night: [1.8, 0.12, 0.25, 0] };
const SUN_DEG = 0.3, SHADOW_DEG = 1.5, SHADOW_PX = 1024;
const GRID = [10, 12, 24, 48], GRID_LOW = [8, 10, 18, 32], B_MAX = 1.6;
const TINT = 0.045;   // how much of the outside the windows take (a light tint, no veil)
// surfaces: [roughness, metalness, grain 0 leather · 1/3 cloth · 2/3 carpet · 1 fine plastic or paint, how strong]
const L0 = 0, CL = 1 / 3, CP = 2 / 3, FP = 1;
export const SURF = { hood: [0.8, 0, L0, 0.75], leather: [0.52, 0, L0, 0.6], cloth: [0.95, 0, CL, 0.35], carpet: [1, 0, CP, 1], plastic: [0.6, 0, FP, 0.5], paint: [0.5, 0.1, FP, 0.35], smooth: [0.35, 0, FP, 0.1],
  rubber: [0.9, 0, FP, 0.2], metal: [0.32, 0.9, FP, 0.15], strap: [0.75, 0, CL, 0.9], dark: [1, 0, FP, 0] };

// ---------------------------------------------------------------------------------------------------- what is seen from a point
// The cabin as a few planes, windows and boxes: enough to know where light comes in. trace(x, y, z, dx, dy, dz) → the brightness there: above 0 outside, below 0 inside.
export function cabinSight(c, wing) {
  const S = glareSurface(c), dw = c.doorWin, rw = c.rearWin, roof = c.roof[1][1], st = c.seat, rs = c.rearSeat;
  const boxes = [];
  const box = (x, y, z, X, Y, Z) => boxes.push([x, y, z, X, Y, Z]);
  for (const sx of [-1, 1]) {
    const x = sx * st.x, h = st.w / 2;
    box(x - h, 0.08, st.z - st.depth / 2, x + h, st.cushionY, st.z + st.depth / 2); box(x - h * 0.95, st.cushionY - 0.05, st.z + st.depth / 2 - 0.05, x + h * 0.95, st.backY, st.z + st.depth / 2 + 0.12);
  }
  box(-rs.w / 2, 0.1, rs.z - 0.22, rs.w / 2, rs.cushionY, rs.z + 0.2); box(-rs.w / 2, rs.cushionY, rs.z + 0.14, rs.w / 2, rs.backY, rs.z + 0.3);
  box(c.pedX[0], 0, -0.4, c.pedX[1], c.yb, 0.1);
  const inWin = (z, y) => (z > dw.z0 && z < dw.z1 && y > dw.y0 && y < dw.y1) || (z > rw.z0 && z < rw.z1 && y > rw.y0 && y < rw.y1 - 0.15 * (z - rw.z0)) || (z < c.wsSide[1][0] + 0.06 && y > c.wsSide[1][1]);
  const front = c.wsBase[0], zb = c.back.z1, lip = c.glareLip;
  return function trace(x, y, z, a, b, e) {   // no arrays in here: it runs some tens of thousands of times when the cockpit opens
    // the panel and the hood: nothing passes below the lip but on the cabin's side of the panel
    if (z < lip && y < c.hood.lipY && y < S.y(x, 0) - 0.01) { const tl = (lip - z) / (e || 1e-9); if (e <= 0 || y + b * tl > S.y(x + a * tl, 0) - c.hood.roll) return -0.02; }
    else if (e < 0) { const tl = (lip - z) / e; if (tl > 0 && Math.abs(x + a * tl) < c.halfW && y + b * tl < c.hood.lipY && y + b * tl < S.y(x + a * tl, 0)) return -0.03; }
    const ia = 1 / (a || 1e-9), ib = 1 / (b || 1e-9), ie = 1 / (e || 1e-9), tx = ((a > 0 ? c.halfW : -c.halfW) - x) * ia, ty = ((b > 0 ? roof - 0.02 : 0) - y) * ib, tz = ((e > 0 ? zb : front) - z) * ie, te = Math.min(tx, ty, tz);
    for (const q of boxes) {
      const x0 = (q[0] - x) * ia, x1 = (q[3] - x) * ia, y0 = (q[1] - y) * ib, y1 = (q[4] - y) * ib, z0 = (q[2] - z) * ie, z1 = (q[5] - z) * ie;
      const t0 = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), t1 = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)); if (t0 > 0 && t0 < t1 && t0 < te) return -0.1;
    }
    const X = x + a * te, Y = y + b * te, Z = z + e * te;
    const open = te === tx ? inWin(Z, Y) : te === ty ? b > 0 && Z < c.roof[0][0] : e < 0 ? Y > c.wsBase[1] : Y > c.back.y1 && Math.abs(X) < 0.35;
    if (!open) return te === ty && b > 0 ? -0.24 : Y > 0.6 ? -0.2 : -0.09;
    if (b <= 0) return 0.36;
    const tw = (wing[0] - y) * ib, zw = z + e * tw;   // the wing from below
    return zw > wing[1] && zw < wing[2] && Math.abs(x + a * tw) < wing[3] ? 0.24 : 1 - 0.25 * b;
  };
}
const spiral = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [r * Math.cos(a), y, r * Math.sin(a)]; });
// the sky seen from each point of the grid: how much (x), and from which side (yzw): light on a surface = x · (1 + side · normal)
export function bakeSky(c, wing, [nx, ny, nz, rays] = GRID) {
  const trace = cabinSight(c, wing), dirs = spiral(rays), lo = [-c.halfW, 0, -0.35], span = [2 * c.halfW, c.roof[1][1], c.back.z1 + 0.35], out = new Uint8Array(nx * ny * nz * 4);
  // the cabin is the same left and right: one half is worked out, the other is its mirror. What lies behind the panel's face takes the
  // light just before it, so that the panel is not darkened by the space behind it
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx / 2; i++) {
    const p = [lo[0] + (span[0] * (i + 0.5)) / nx, lo[1] + (span[1] * (j + 0.5)) / ny, lo[2] + (span[2] * (k + 0.5)) / nz], s = [0, 0, 0, 0];
    if (p[1] > c.yB && p[1] < c.hood.lipY && p[2] < 0.07) p[2] = 0.07;
    for (const d of dirs) { const l = Math.abs(trace(p[0], p[1], p[2], d[0], d[1], d[2])); s[0] += l; for (let q = 0; q < 3; q++) s[q + 1] += l * d[q]; }
    const o = ((k * ny + j) * nx + i) * 4, m = ((k * ny + j) * nx + nx - 1 - i) * 4;
    out[o] = out[m] = Math.min(255, Math.round((s[0] / dirs.length) * 255 * 1.4));
    for (let q = 1; q < 4; q++) { const g = 0.5 * Math.max(-1, Math.min(1, (2 * s[q]) / s[0] / B_MAX)); out[o + q] = Math.round(255 * (0.5 + g)); out[m + q] = Math.round(255 * (0.5 + (q === 1 ? -g : g))); }
  }
  return { data: out, lo, span, size: [nx, ny, nz] };
}

// ---------------------------------------------------------------------------------------------------- the grain
// one tile of four fine textures in the four channels: leather, cloth, carpet, powder paint. 0.5 = the plain surface
export function grainTile(n = 128) {
  const px = new Uint8Array(n * n * 4); let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const cells = 13, pt = Array.from({ length: cells * cells }, () => [rnd(), rnd()]), white = Float32Array.from({ length: n * n }, rnd), at = (x, y) => white[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x / n) * cells, v = (y / n) * cells, cx = Math.floor(u), cy = Math.floor(v); let f1 = 9, f2 = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = pt[((cy + j + cells) % cells) * cells + ((cx + i + cells) % cells)], d = Math.hypot(cx + i + q[0] - u, cy + j + q[1] - v); if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
    const o = (y * n + x) * 4, w = (2 * Math.PI * 16) / n, over = (Math.floor(x / 4) + Math.floor(y / 4)) % 2, soft = (at(x, y) * 2 + at(x + 1, y) + at(x - 1, y) + at(x, y + 1) + at(x, y - 1)) / 6;
    px[o] = 255 * Math.min(1, 0.15 + 1.5 * (f2 - f1)); px[o + 1] = 255 * (0.35 + 0.5 * Math.abs(over ? Math.sin(x * w) : Math.sin(y * w)) * (0.7 + 0.3 * at(x >> 2, y >> 2))); px[o + 2] = 255 * at(x, y); px[o + 3] = 255 * soft;
  }
  return px;
}

// ---------------------------------------------------------------------------------------------------- the shader pieces
const VERT_PARS = "varying vec3 vCk;\n#ifdef CK_SURF\nattribute vec4 surf; varying vec4 vSurf;\n#endif";
const VERT_MAIN = "{ vec4 ckP = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\nckP = instanceMatrix * ckP;\n#endif\nvCk = ( modelMatrix * ckP ).xyz; }\n#ifdef CK_SURF\nvSurf = surf;\n#endif";
const PARS = /* glsl */`
varying vec3 vCk;
uniform sampler3D ckVol; uniform vec3 ckLo, ckSpan, ckSun; uniform vec4 ckDoor, ckRear, ckHood, ckWing; uniform vec2 ckCab;
#ifdef CK_SURF
varying vec4 vSurf; uniform sampler2D ckGrain;
float ckG( vec2 q ) { vec4 g = texture2D( ckGrain, q ); return vSurf.z < 0.17 ? g.r : vSurf.z < 0.5 ? g.g : vSurf.z < 0.83 ? g.b : g.a; }
#endif
float ckTop( float x ) { return ckHood.y - ckHood.w * ( 1.0 - pow( max( 0.0, 1.0 - pow( min( 1.0, abs( x ) / ckHood.z ), ${RIM.p.toFixed(1)} ) ), ${(1 / RIM.q).toFixed(5)} ) ); }
float ckIn( vec2 q, vec4 w, float e ) { vec2 a = smoothstep( w.xz - e, w.xz + e, q ) * ( 1.0 - smoothstep( w.yw - e, w.yw + e, q ) ); return a.x * a.y; }
float ckSky( vec3 p, vec3 n ) {
	vec4 s = texture( ckVol, ( p + n * 0.05 - ckLo ) / ckSpan );
	return max( 0.015, s.x * ( 1.0 + ${B_MAX.toFixed(1)} * dot( n, s.yzw * 2.0 - 1.0 ) ) );
}
float ckSunIn( vec3 p ) {
	vec3 d = ckSun; float e = 0.012, k = 0.0;
	float up = ( ckWing.x - p.y ) / max( d.y, 1e-3 ); vec3 q = p + d * up;   // the wing over the cabin
	float wing = 1.0 - ( 1.0 - smoothstep( ckWing.w - 0.05, ckWing.w + 0.05, abs( q.x ) ) ) * ckIn( vec2( q.z, 0.5 ), vec4( ckWing.yz, 0.0, 1.0 ), 0.02 );
	float tx = ( ( d.x > 0.0 ? ckCab.x : -ckCab.x ) - p.x ) / ( abs( d.x ) < 1e-3 ? 1e-3 : d.x ); q = p + d * tx;   // out through a side window
	k += ckIn( q.zy, ckDoor, e ) + ckIn( q.zy, ckRear, e ) + ckIn( q.zy, vec4( -0.2, ckDoor.x - 0.12, 0.74, 1.09 ), e );
	float ty = ( ckCab.y - p.y ) / max( d.y, 1e-3 ); q = p + d * ty;   // or through the windshield
	k += ( 1.0 - smoothstep( 0.30, 0.33, q.z ) ) * ( 1.0 - smoothstep( ckCab.x - 0.02, ckCab.x, abs( q.x ) ) );
	float under = step( p.z, ckHood.x ) * step( p.y, ckTop( p.x ) - 0.012 ), tl = ( ckHood.x - p.z ) / ( abs( d.z ) < 1e-3 ? -1e-3 : d.z ); q = p + d * tl;   // the hood
	float lip = ckTop( q.x );
	if ( under > 0.5 ) k *= tl > 0.0 ? 1.0 - smoothstep( lip - 0.035, lip - 0.02, q.y ) : 0.0;
	else if ( tl > 0.0 ) k *= smoothstep( lip - 0.012, lip + 0.004, q.y );
	return min( k, 1.0 ) * wing;
}
#ifdef CK_PANEL
uniform vec4 ckBez[ CK_PANEL ];
float ckEdge( vec3 p ) {   // the shade under the hood's padding and round what stands on the panel
	float h = ckTop( p.x ) - 0.05 - p.y, k = 1.0 - 0.72 * exp( -max( h, 0.0 ) * 22.0 );
	for ( int i = 0; i < CK_PANEL; i ++ ) { vec2 q = abs( p.xy - ckBez[ i ].xy ) - ckBez[ i ].zw; float s = length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ); if ( s > 0.0 ) k *= 1.0 - ( p.y < ckBez[ i ].y ? 0.5 : 0.32 ) * exp( -s * 130.0 ); }
	return k;
}
#endif
#ifdef CK_SHEEN
uniform vec3 ckGlass;
// what a surface mirrors: the windows, each where it is seen from here (wider and weaker the rougher the surface), and the sun (the GGX lobe of
// three's standard material). f0 the colour looked at straight on, ro the roughness, S the sun that arrives, k how open the place is
vec3 ckSheen( vec3 p, vec3 n, vec3 f0, float ro, vec3 S, float k ) {
	vec3 v = normalize( cameraPosition - p ), r = reflect( -v, n ); float nv = max( dot( n, v ), 0.0 ), e = 0.02 + 0.4 * ro;
	vec3 f = f0 + ( max( vec3( 1.0 - ro ), f0 ) - f0 ) * pow( 1.0 - nv, 5.0 ), q = p + r * ( ( ( r.x > 0.0 ? ckCab.x : -ckCab.x ) - p.x ) / ( abs( r.x ) < 1e-3 ? 1e-3 : r.x ) );
	float w = ckIn( q.zy, ckDoor, e ) + ckIn( q.zy, ckRear, e ), y = p.y - r.y * ( p.z + 0.1 ) / min( r.z, -0.02 );
	w += ( 1.0 - smoothstep( -0.1, 0.1, r.z ) ) * smoothstep( ckHood.y - e, ckHood.y + e, y ) * ( 1.0 - smoothstep( ckCab.y - e, ckCab.y + e, y ) );
	vec3 h = normalize( v + ckSun ); float a = ro * ro, nh = max( dot( n, h ), 0.0 ), d = nh * nh * ( a * a - 1.0 ) + 1.0, lh = max( dot( ckSun, h ), 0.1 );
	f *= smoothstep( 0.0, 0.25, dot( n, v ) );   // none where a round surface turns away from the eye: single pixels there took the whole window's light
	return f * ( ckGlass * min( w, 1.0 ) * min( 1.0, 0.1 + 1.6 * k ) + S * ( max( dot( n, ckSun ), 0.0 ) * a * a / ( 12.566 * d * d * max( lh * lh * ( ro + 0.5 ), 0.1 ) ) ) );
}
#endif
`;
const NORMAL = /* glsl */`
vec3 ckN = inverseTransformDirection( normal, viewMatrix ); float ckGr = 0.0;
#ifdef CK_SURF
{
	vec3 a = abs( ckN ), U = a.x > a.y && a.x > a.z ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 ), V = a.y >= a.x && a.y >= a.z ? vec3( 0.0, 0.0, 1.0 ) : vec3( 0.0, 1.0, 0.0 );
	vec2 q = vec2( dot( vCk, U ), dot( vCk, V ) ) * ( vSurf.z < 0.17 ? 34.0 : vSurf.z < 0.5 ? 26.0 : 21.0 ); float g = ckG( q );
	ckGr = ( g - 0.5 ) * vSurf.w;
	#ifdef CK_BUMP
		float s = vSurf.w * CK_BUMP; vec3 t = ( ckG( q + vec2( 0.008, 0.0 ) ) - g ) * U + ( ckG( q + vec2( 0.0, 0.008 ) ) - g ) * V;
		ckN = normalize( ckN - s * ( t - ckN * dot( t, ckN ) ) ); normal = normalize( ( viewMatrix * vec4( ckN, 0.0 ) ).xyz );
	#endif
}
diffuseColor.rgb *= 1.0 + 0.55 * ckGr;
#endif
#ifdef CK_SHEEN
	#ifdef CK_SURF
		float ckRo = clamp( vSurf.x - 0.25 * ckGr, 0.05, 1.0 ); vec3 ckF0 = mix( vec3( 0.04 ), diffuseColor.rgb, vSurf.y ); diffuseColor.rgb *= 1.0 - vSurf.y;
	#else
		float ckRo = 0.58; vec3 ckF0 = vec3( 0.04 );   // the panel's powder paint
	#endif
#endif
`;
const AMBIENT = /* glsl */`
{
	float k = ckSky( vCk, ckN );
	#ifdef CK_PANEL
		k *= 1.3 * ckEdge( vCk );   // the panel has to be read: a little more than the sky alone gives it
	#endif
	irradiance *= k; iblIrradiance *= k;
	#if defined( RE_IndirectSpecular )
		radiance *= min( 1.0, 0.1 + 1.6 * k );
	#endif
	#ifdef CK_SHEEN
		totalEmissiveRadiance += ckSheen( vCk, ckN, ckF0, ckRo, directLight.color, k );   // directLight: the sun, the last of three's lights
	#endif
}
`;
// three's loop over the lights, with the sun let in by the windows; a light that gives nothing here (out of the sun, a lamp that is off)
// is passed over: three works out the whole reflection for each of them otherwise
const SUN_FROM = "getDirectionalLightInfo( directionalLight, directLight );";
const LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace(SUN_FROM, SUN_FROM + "\n\t\tdirectLight.color *= ckSunIn( vCk ); directLight.visible = directLight.color.r > 0.001;").replaceAll("RE_Direct( directLight,", "if ( directLight.visible ) RE_Direct( directLight,");

export function createMats({ cabin: c, level = "high", wing, MT = (m) => m, TX = (t) => t }) {
  const high = level !== "low", all = [], sky = bakeSky(c, wing, high ? GRID : GRID_LOW);
  const vol = TX(new THREE.Data3DTexture(sky.data, ...sky.size)); vol.format = THREE.RGBAFormat; vol.minFilter = vol.magFilter = THREE.LinearFilter; vol.needsUpdate = true;
  const gN = high ? 256 : 128, grain = TX(new THREE.DataTexture(grainTile(gN), gN, gN)); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.magFilter = THREE.LinearFilter; grain.minFilter = THREE.LinearMipmapLinearFilter; grain.generateMipmaps = true; grain.anisotropy = high ? 2 : 1; grain.needsUpdate = true;
  const dw = c.doorWin, rw = c.rearWin, V4 = (...a) => new THREE.Vector4(...a), V3 = (a) => new THREE.Vector3(...a);
  const U = { ckVol: { value: vol }, ckGrain: { value: grain }, ckLo: { value: V3(sky.lo) }, ckSpan: { value: V3(sky.span) }, ckSun: { value: V3([-0.3, 0.8, -0.5]).normalize() },
    ckDoor: { value: V4(dw.z0 + 0.02, dw.z1, dw.y0, dw.y1) }, ckRear: { value: V4(rw.z0, rw.z1 - 0.06, rw.y0, rw.y1 - 0.04) }, ckHood: { value: V4(c.glareLip, c.hood.lipY, c.hood.half, c.hood.drop) },
    ckWing: { value: V4(...wing) }, ckCab: { value: new THREE.Vector2(c.halfW, c.roof[1][1] - 0.02) }, ckBez: { value: Array.from({ length: 6 }, () => V4(9, 9, 0.01, 0.01)) }, ckGlass: { value: new THREE.Color(0, 0, 0) } };
  // the shader of one of three's lit materials with the cabin's light; an earlier onBeforeCompile of the material stays
  function wire(m, { surf = false, panel = false } = {}) {
    const before = m.onBeforeCompile, key0 = m.customProgramCacheKey ? m.customProgramCacheKey() : "", std = !!m.isMeshStandardMaterial;
    m.defines = { ...(m.defines || {}), ...(surf && { CK_SURF: "" }), ...(surf && high && { CK_BUMP: "0.5" }), ...((surf || panel) && high && { CK_SHEEN: "" }), ...(panel && { CK_PANEL: "6" }) };
    m.onBeforeCompile = (sh, r) => {
      if (before) before(sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + VERT_PARS).replace("#include <project_vertex>", "#include <project_vertex>\n" + VERT_MAIN);
      let f = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + PARS).replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + NORMAL + (panel ? "\nif ( vCk.y > ckTop( vCk.x ) - 0.012 && vCk.z < 0.05 ) discard;" : ""));
      f = f.replace("#include <lights_fragment_begin>", LIGHTS).replace("#include <lights_fragment_end>", AMBIENT + "#include <lights_fragment_end>");
      if (std) f = f.replace("#include <lights_fragment_maps>", THREE.ShaderChunk.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );", ""));   // the soft light is the sky's, read above: the environment is for reflections only
      sh.fragmentShader = f;
    };
    m.customProgramCacheKey = () => `ck4-${key0}-${surf}-${panel}-${std}-${high}`;
    all.push(m); return m;
  }
  // The cabin's own surfaces and the panel fill most of the screen: a plain material with the sheen above (roughness and metal per surface).
  // three's standard material with the environment looked nearly the same on them and cost half as much again;
  // the controls, small and nearer to a mirror, have it
  const cabin = wire(MT(new THREE.MeshLambertMaterial({ vertexColors: true })), { surf: true });
  // roughness and metalness of the controls' kinds (cockpit3d.js kindDefs); a kind not named here is plastic
  const KIND = { shaft: [0.28, 0.85], yoke: [0.48, 0], cord: [0.8, 0], pedal: [0.42, 0.35], wheel: [0.7, 0], paddle: [0.45, 0], breaker: [0.5, 0], knob: [0.48, 0], throttle: [0.38, 0], mixture: [0.42, 0], toggle: [0.32, 0.3], fsel: [0.45, 0], key: [0.32, 0.6], mic: [0.5, 0], fixed: [0.42, 0.25],
    capUp: [0.62, 0], capLo: [0.62, 0], rock: [0.5, 0], mark: [0.55, 0], hardware: [0.55, 0] };
  const COPY = ["map", "emissiveMap", "vertexColors", "side", "transparent", "opacity", "onBeforeCompile", "customProgramCacheKey"];
  function part(name, src) {
    if (!src.isMeshLambertMaterial && !src.isMeshStandardMaterial) return src;
    let m = src;
    if (high && !src.isMeshStandardMaterial) { const k = KIND[name] || [0.6, 0]; m = MT(new THREE.MeshStandardMaterial({ roughness: k[0], metalness: k[1] })); for (const q of COPY) if (src[q] !== undefined && src[q] !== null) m[q] = src[q]; m.color.copy(src.color); m.emissive.copy(src.emissive); }
    return wire(m);
  }
  const panel = (tex) => wire(MT(new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0x000000 })), { panel: true });
  // the windows: they take a little of the light and mirror a little of the sky at a slant (premultiplied: what is added, and what is kept)
  const glassU = { ckMirror: { value: new THREE.Color(0, 0, 0) } };
  const glass = MT(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, premultipliedAlpha: true, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false, toneMapped: false }));
  glass.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, glassU);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vGw; varying vec3 vGn;").replace("#include <project_vertex>", "#include <project_vertex>\nvGw = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vGn = normal;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vGw; varying vec3 vGn; uniform vec3 ckMirror;").replace("#include <premultiplied_alpha_fragment>",
      `float ckF = pow( 1.0 - min( 1.0, abs( dot( normalize( vGn ), normalize( cameraPosition - vGw ) ) ) ), 5.0 ); gl_FragColor = vec4( ckMirror * ckF, ${TINT} + 0.3 * ckF );`);
  };
  // a display's glass
  const screenU = { ckGlow: { value: 0 } };
  function screen(m) {
    if (!high) return m;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, screenU, { ckDoor: U.ckDoor, ckRear: U.ckRear, ckCab: U.ckCab });
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCk;").replace("#include <project_vertex>", "#include <project_vertex>\nvCk = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCk; uniform float ckGlow; uniform vec4 ckDoor, ckRear; uniform vec2 ckCab;\nfloat ckIn( vec2 q, vec4 w, float e ) { vec2 a = smoothstep( w.xz - e, w.xz + e, q ) * ( 1.0 - smoothstep( w.yw - e, w.yw + e, q ) ); return a.x * a.y; }")
        .replace("#include <opaque_fragment>", `{ vec3 r = normalize( vCk - cameraPosition ); r.z = abs( r.z ); vec3 q = vCk + r * ( ( r.x > 0.0 ? ckCab.x : -ckCab.x ) - vCk.x ) / ( abs( r.x ) < 1e-3 ? 1e-3 : r.x );
	outgoingLight += ckGlow * ( 0.0015 + 0.0105 * ( ckIn( q.zy, ckDoor, 0.1 ) + ckIn( q.zy, ckRear, 0.1 ) ) ) * vec3( 0.85, 0.95, 1.0 ); }\n#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => "ck-screen"; return m;
  }

  // ---- the lights
  const hemi = new THREE.HemisphereLight("#ffffff", "#444444", 1), sun = new THREE.DirectionalLight("#ffffff", 1); hemi.name = "cockpit-ambient"; sun.name = "cockpit-sun";
  const mid = new THREE.Vector3(0, 0.6, 0.75); sun.target.position.copy(mid);
  function lights(group) { group.add(hemi, sun, sun.target); return { hemi, sun }; }
  let shadowOn = false;
  // what casts a shadow does it in a depth material of ours: the library's own lives as long as its renderer, and could not be freed with the cockpit
  const depth = high ? new THREE.MeshDepthMaterial() : null;
  const casts = (m) => { m.castShadow = true; if (depth) m.customDepthMaterial = depth; };
  function shadow(on) {
    shadowOn = !!(on && high); sun.castShadow = shadowOn; if (!shadowOn) return;
    const s = sun.shadow, k = s.camera; s.mapSize.set(SHADOW_PX, SHADOW_PX); k.left = k.bottom = -1.15; k.right = k.top = 1.15; k.near = 0.1; k.far = 4; s.bias = -0.0012; s.normalBias = 0.006; s.radius = 3; s.autoUpdate = false; s.needsUpdate = true; k.updateProjectionMatrix();
  }
  const stale = () => { if (shadowOn) sun.shadow.needsUpdate = true; };
  // ---- the time of day, and where the sun is
  let time = "day", renderer = null, envRT = null, envOf = "", lastQ = null, sunW = [0, 1, 0];
  const drawnAt = new THREE.Vector3(), shadeAt = new THREE.Vector3(), dir = new THREE.Vector3();
  function makeEnv() {
    if (!high || !renderer || envOf === time) return;
    envOf = time;
    const T = TIMES[time], white = new THREE.Color(1, 1, 1), soft = (h) => { const q = new THREE.Color(h); return q.lerp(white.setScalar(Math.max(q.r, q.g, q.b)), 0.55); }, zen = soft(T.zenith), hor = soft(T.horizon), gnd = new THREE.Color(T.hemi[1]).lerp(hor, 0.3), trace = cabinSight(c, wing), at = [0, 0.98, 0.55], sg = new THREE.SphereGeometry(5, 48, 32), pa = sg.attributes.position, cols = [], k = new THREE.Color();
    const top = Math.max(zen.r, zen.g, zen.b, hor.b);
    for (let i = 0; i < pa.count; i++) {
      const d = new THREE.Vector3().fromBufferAttribute(pa, i).normalize(), q = trace(...at, d.x, d.y, d.z), open = q > 0, l = Math.abs(q);
      if (open) { if (d.y > 0) k.copy(hor).lerp(zen, Math.pow(d.y, 0.6)).multiplyScalar(l < 0.3 ? 0.35 : 1.6); else k.copy(hor).lerp(gnd, Math.min(1, -d.y * 5)); } else k.setScalar(l * top * 1.2);
      cols.push(k.r, k.g, k.b);
    }
    sg.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    const sm = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }), sc = new THREE.Scene(); sc.add(new THREE.Mesh(sg, sm));
    const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(sc, 0.03); pm.dispose(); sg.dispose(); sm.dispose();
    if (envRT) envRT.dispose(); envRT = rt;
    for (const m of all) if (m.isMeshStandardMaterial) { const first = !m.envMap; m.envMap = rt.texture; if (first) m.needsUpdate = true; }
  }
  function setTime(t) {
    time = TIMES[t] ? t : "day"; const T = TIMES[time], [amb, su, env, scr] = CABIN_LIGHT[time], [col, , el, az] = T.sun, ce = Math.cos(el * D2R);
    hemi.color.set(T.hemi[0]).lerp(new THREE.Color(1, 1, 1), 0.7); hemi.groundColor.set(T.hemi[1]).lerp(hemi.color, 0.8);
    hemi.intensity = amb; sun.color.set(col); sun.intensity = su; screenU.ckGlow.value = scr;
    glassU.ckMirror.value.set(T.horizon).multiplyScalar(0.35); U.ckGlass.value.set(T.horizon).multiplyScalar(1.4 * env);
    sunW = [Math.sin(az * D2R) * ce, Math.sin(el * D2R), -Math.cos(az * D2R) * ce];
    makeEnv(); for (const m of all) if (m.isMeshStandardMaterial) m.envMapIntensity = env;
    lastQ = null; place(1e9);
  }
  function place(force = 0) {
    const s = U.ckSun.value; if (!force && dir.dot(drawnAt) > Math.cos(SUN_DEG * D2R)) return false;
    drawnAt.copy(dir); s.copy(dir); sun.position.copy(mid).addScaledVector(dir, 2);
    if (force || dir.dot(shadeAt) < Math.cos(SHADOW_DEG * D2R)) { shadeAt.copy(dir); stale(); }
    return true;
  }
  // the sun in the cockpit frame, from the aircraft's attitude (sim/fdm.js kin); nothing is worked out while the attitude stands still
  function sunOf(kin) {
    const q = kin && kin.q; if (!q) return false;
    if (lastQ && Math.abs(q[0] - lastQ[0]) + Math.abs(q[1] - lastQ[1]) + Math.abs(q[2] - lastQ[2]) + Math.abs(q[3] - lastQ[3]) < 1e-3) return false;
    const first = !lastQ; lastQ = lastQ || [0, 0, 0, 0]; for (let i = 0; i < 4; i++) lastQ[i] = q[i];
    const M = cockpitAxesToWorld(kin); dir.set(M[0][0] * sunW[0] + M[1][0] * sunW[1] + M[2][0] * sunW[2], M[0][1] * sunW[0] + M[1][1] * sunW[1] + M[2][1] * sunW[2], M[0][2] * sunW[0] + M[1][2] * sunW[1] + M[2][2] * sunW[2]).normalize();
    return place(first ? 1 : 0) || first;
  }
  const bezels = (rects) => { rects.slice(0, 6).forEach((r, i) => U.ckBez.value[i].set(...r)); for (let i = rects.length; i < 6; i++) U.ckBez.value[i].set(9, 9, 0.01, 0.01); };
  dir.copy(U.ckSun.value); setTime("day");
  return { level, high, cabin, glass, part, panel, screen, lights, shadow, casts, stale, setTime, sun: sunOf, bezels, setRenderer(r) { renderer = r; if (high) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; shadow(true); } makeEnv(); for (const m of all) if (m.isMeshStandardMaterial) m.envMapIntensity = CABIN_LIGHT[time][2]; },
    dispose() { if (depth) depth.dispose(); if (envRT) envRT.dispose(); if (sun.shadow.map) sun.shadow.map.dispose(); } };
}
