// Depth without a screen effect, made on the graphics card and kept in textures (nothing is read back to the page):
//  1. the contact shadow: the aircraft seen from straight above, once whole and once only its parts near the ground, each blurred and
//     laid on the ground under it (soft and wide under the wing, darker and tighter under the wheels);
//  2. ambient occlusion baked into a texture in the layout of detail.js: from many directions round the aircraft, what each point of the
//     painted skin can see of the sky. It dims the image-based light only (aoMap), so the body is darker under the wing and at the roots.
// Both are made at load, the occlusion a few directions a frame so the page never stalls; the shadow again when the parts move apart.
import * as THREE from "three";

const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
// a soft blur along one axis (five reads that stand for nine); it carries two numbers a texel, so it serves the shadow's picture and the occlusion's sums alike
const BLUR = "varying vec2 vUv; uniform sampler2D src; uniform vec2 step; void main(){ vec2 a = texture2D(src, vUv).rg * 0.2270270270; a += (texture2D(src, vUv + step * 1.3846153846).rg + texture2D(src, vUv - step * 1.3846153846).rg) * 0.3162162162; a += (texture2D(src, vUv + step * 3.2307692308).rg + texture2D(src, vUv - step * 3.2307692308).rg) * 0.0702702703; gl_FragColor = vec4(a, 0.0, 1.0); }";

/** renderer, scene, the model's root; hide: what is not the aircraft (ground, walls, clouds, the shadow itself); ground: {x, size} of the shadow's square */
export function makeShade(renderer, scene, root, { hide = [], ground = { x: 0, size: 14 } } = {}) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const rtOpt = { depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter };
  // run f with the renderer drawing the bare aircraft into render targets, then put everything back
  function bare(f) { const was = hide.map((o) => o.visible), keep = { bg: scene.background, om: scene.overrideMaterial, rt: renderer.getRenderTarget(), ac: renderer.autoClear, col: renderer.getClearColor(new THREE.Color()), al: renderer.getClearAlpha() };
    hide.forEach((o) => (o.visible = false)); scene.background = null; renderer.autoClear = true;
    try { f(); } finally { hide.forEach((o, i) => (o.visible = was[i])); scene.background = keep.bg; scene.overrideMaterial = keep.om; renderer.setRenderTarget(keep.rt); renderer.autoClear = keep.ac; renderer.setClearColor(keep.col, keep.al); } }
  const draw = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quad, quadCam); };

  // ---- 1. the contact shadow
  const S = 256, A = new THREE.WebGLRenderTarget(S, S, rtOpt), B = new THREE.WebGLRenderTarget(S, S, rtOpt), C = new THREE.WebGLRenderTarget(S, S, rtOpt), out = new THREE.WebGLRenderTarget(S, S, rtOpt);
  const blur = pass(BLUR, { src: { value: null }, step: { value: new THREE.Vector2() } });
  const mix = pass("varying vec2 vUv; uniform sampler2D all; uniform sampler2D low; void main(){ float a = clamp(texture2D(all, vUv).r * 0.56 + texture2D(low, vUv).r * 0.42, 0.0, 0.86); vec2 e = smoothstep(vec2(0.0), vec2(0.06), vUv) * smoothstep(vec2(0.0), vec2(0.06), 1.0 - vUv); gl_FragColor = vec4(0.0, 0.0, 0.0, a * e.x * e.y); }", { all: { value: null }, low: { value: null } });
  const LOW = 0.45, half = ground.size / 2, top = new THREE.OrthographicCamera(-half, half, half, -half, 0.01, 8);
  // seen from above with the nose's side of the picture kept on the nose's side of the ground square (right = +x, up = -z)
  const look = (h) => { top.position.set(ground.x, h, 0); top.up.set(0, 0, -1); top.lookAt(ground.x, 0, 0); top.far = h; top.updateProjectionMatrix(); top.updateMatrixWorld(true); };
  // blur a picture in place: across then down for each radius, small radii first so the wide steps find no hard edge
  const soften = (t, radii, tmp = B) => { for (const k of radii) { blur.uniforms.src.value = t.texture; blur.uniforms.step.value.set(k / t.width, 0); draw(blur, tmp); blur.uniforms.src.value = tmp.texture; blur.uniforms.step.value.set(0, k / t.width); draw(blur, t); } };
  function shadow() { bare(() => { scene.overrideMaterial = white; renderer.setClearColor(0x000000, 1);
      look(6); renderer.setRenderTarget(A); renderer.render(scene, top); soften(A, [1, 2, 3.4, 2.4]);   // the whole aircraft: wide and soft
      look(LOW); renderer.setRenderTarget(C); renderer.render(scene, top); soften(C, [1, 1.4]);   // what stands close to the ground (the wheels and their fairings): tight and dark
      mix.uniforms.all.value = A.texture; mix.uniforms.low.value = C.texture; draw(mix, out); }); return out.texture; }

  // ---- 2. ambient occlusion in the skin's own texture layout
  let ao = null;
  /** meshes: the painted meshes that carry the sheet's layout; mats: their materials; pose(f): runs f with the aircraft whole and at rest (the bake must not see parts moved apart or hidden) */
  function occlusion(meshes, mats, { size = 512, depth = 512, dirs = 48, perFrame = 2, pose = (f) => f() } = {}) {
    if (!(renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float"))) return null;   // the sums need a half-float target
    const LAYER = 5; meshes.forEach((m) => m.layers.enable(LAYER));
    const box = new THREE.Box3().setFromObject(root), sph = box.getBoundingSphere(new THREE.Sphere()), R = sph.radius * 1.02;
    const dRT = new THREE.WebGLRenderTarget(depth, depth, { depthTexture: new THREE.DepthTexture(depth, depth), magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
    const hf = { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }, sum = new THREE.WebGLRenderTarget(size, size, hf), tmp = new THREE.WebGLRenderTarget(size, size, hf);
    const res = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    const cam = new THREE.OrthographicCamera(-R, R, R, -R, 0.1, R * 2 + 0.2), back = new THREE.MeshBasicMaterial({ side: THREE.BackSide, colorWrite: false });   // back faces: a closed skin does not shade itself
    const acc = new THREE.ShaderMaterial({ uniforms: { depthMap: { value: dRT.depthTexture }, lightVP: { value: new THREE.Matrix4() }, toLight: { value: new THREE.Vector3() } },
      vertexShader: "uniform mat4 lightVP; varying vec4 vL; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vL = lightVP * w; vN = mat3(modelMatrix) * normal; gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0); }",
      fragmentShader: "uniform sampler2D depthMap; uniform vec3 toLight; varying vec4 vL; varying vec3 vN; void main(){ vec3 p = vL.xyz / vL.w * 0.5 + 0.5; float w = max(dot(normalize(vN), toLight), 0.0); float lit = p.z - 0.0012 <= texture2D(depthMap, p.xy).r ? 1.0 : 0.0; gl_FragColor = vec4(lit * w, w, 0.0, 1.0); }",
      depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    // the result: the share of the sky each texel sees. The sums are blurred first (both of them, so empty texels weigh nothing): the hard edges of the many
    // single shadows melt into a soft shade, and the empty border round an island takes the island's value, so its edge does not turn light when filtered
    const fin = pass("varying vec2 vUv; uniform sampler2D sum; uniform float px; void main(){ vec2 c = texture2D(sum, vUv).rg; if (c.g < 0.0005) { c = vec2(0.0); for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) c += texture2D(sum, vUv + vec2(float(i), float(j)) * px * 3.0).rg; } float r = c.g > 0.0005 ? c.r / c.g : 1.0; r = mix(FLOOR, 1.0, pow(min(r / 0.96, 1.0), 1.15)); gl_FragColor = vec4(r, r, r, 1.0); }".replace("FLOOR", "0.2"), { sum: { value: sum.texture }, px: { value: 1 / size } });
    const blank = pass("void main(){ gl_FragColor = vec4(1.0); }", {}); bare(() => draw(blank, res)); blank.dispose();   // white (nothing hidden) until the sums are in; drawn, not cleared, so the smaller copies are made too
    let done = 0, first = true; const d = new THREE.Vector3();
    ao = { texture: res.texture, target: res, pending: true, dirs, size, ms: 0,
      step() { if (!ao.pending) return false; const t0 = performance.now();
        pose(() => bare(() => { for (let k = 0; k < perFrame && done < dirs; k++, done++) {
            const y = 1 - (2 * (done + 0.5)) / dirs, r = Math.sqrt(1 - y * y), a = done * 2.399963229728653; d.set(Math.cos(a) * r, y, Math.sin(a) * r);   // evenly over the whole sphere (a golden-angle spiral)
            cam.position.copy(sph.center).addScaledVector(d, R + 0.1); cam.up.set(0, Math.abs(d.y) > 0.99 ? 0 : 1, Math.abs(d.y) > 0.99 ? 1 : 0); cam.lookAt(sph.center); cam.updateMatrixWorld(true);
            cam.layers.set(0); scene.overrideMaterial = back; renderer.setRenderTarget(dRT); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, cam);
            acc.uniforms.lightVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); acc.uniforms.toLight.value.copy(d);
            cam.layers.set(LAYER); scene.overrideMaterial = acc; renderer.setRenderTarget(sum); renderer.autoClear = false; if (first) { renderer.setClearColor(0x000000, 0); renderer.clear(); first = false; } renderer.render(scene, cam); renderer.autoClear = true; }
          if (done >= dirs) { scene.overrideMaterial = null; soften(sum, [1, 1.3], tmp); draw(fin, res); } }));
        ao.ms += performance.now() - t0; if (done >= dirs) { ao.pending = false; fin.dispose(); dRT.depthTexture.dispose(); dRT.dispose(); sum.dispose(); tmp.dispose(); acc.dispose(); back.dispose(); }
        return true; },
      dispose() { res.dispose(); if (ao.pending) { ao.pending = false; fin.dispose(); dRT.depthTexture.dispose(); dRT.dispose(); sum.dispose(); tmp.dispose(); acc.dispose(); back.dispose(); } } };
    for (const m of mats) { m.aoMap = res.texture; m.aoMapIntensity = 1; m.needsUpdate = true; }
    return ao; }

  return { shadow, occlusion, shadowTarget: out, get ao() { return ao; }, dispose() { [A, B, C, out].forEach((t) => t.dispose()); blur.dispose(); mix.dispose(); quad.geometry.dispose(); white.dispose(); ao?.dispose(); } };
}
