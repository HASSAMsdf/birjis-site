// Birjis Cessna 172 viewer (three.js 0.187, WebGLRenderer). Lazy: starts when #viewer is on screen (poster first) or on a tap.
// Render on demand; quality levels low/medium/high (auto + manual); one raycaster for hover and click, climbing to the nearest
// named part; Arabic labels with CSS2DRenderer; composed exploded view; cutaway (clipping plane, cut faces tinted); X-ray; systems;
// camera presets with limits; isolate; paint; environments; airflow; all animations; guided tours; the IO-360 engine lab;
// a text list and a part picker for keyboards and screen readers; prefers-reduced-motion respected.
import * as THREE from "three";
import { OrbitControls } from "three-v2/examples/jsm/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three-v2/examples/jsm/renderers/CSS2DRenderer.js";
import { makeEnv, ENVS } from "./envs.js";
import { skinDetail } from "./detail.js";
import { makeShade } from "./shade.js";
import { makeLook } from "./look.js";
import { buildC172, chooseSmall, closeUp, SYS, CYL, TRAVEL, CABIN } from "./model.js";
import { CORE } from "./parts/engine.js";
import { TOURS } from "./tours.js";
import { approxChip } from "../render.mjs";

const host = document.getElementById("v3d");
// where the viewer's links go: the site's pages by default. A copy without the site (the owner's review copy, tools/pages/review_book.mjs)
// sets window.BIRJIS_VIEWER_LINKS to its own views; a link set to null is not shown (the cockpit and Meyslon need the site).
const LINK = { part: (id) => `/c172/parts/${id}/`, ask: (id) => `/c172/parts/${id}/#askBox`, lesson: (id) => (window.BIRJIS_LIVE && !window.BIRJIS_LIVE.includes(id) ? "" : `/c172/lessons/${id[0] === "E" ? "engineer" : "pilot"}/${id.toLowerCase()}/`),   // no link to a lesson this deploy does not publish
   cockpit: "/#c172-cockpit", ...(window.BIRJIS_VIEWER_LINKS || {}) };
// deep links: ?parts=a,b&mode=xray (the site) or the same in the hash, #parts=a,b&mode=xray (a copy where only the hash is safe to use);
// a hash with parts= wins, so a new hash on an open page shows its parts
const param = (k) => new URLSearchParams(/[#&]parts=/.test(location.hash) ? location.hash.slice(1) : location.search).get(k);
function boot() {
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PHONE = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 820;
  let started = false; const start = () => { if (!started) { started = true; init().catch((e) => fail("init", e)); } };
  document.getElementById("v3dStart")?.addEventListener("click", start);
  if (param("parts") || location.hash === "#viewer" || host.hasAttribute("data-autostart")) start();
  else if (PHONE) { /* phones: the poster stays until a tap (saves data and keeps the page fast on mid-range Android) */ }
  else if ("IntersectionObserver" in window) { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: "120px" }); io.observe(host); }
  addEventListener("hashchange", () => { if (location.hash === "#viewer" || param("parts")) start(); });   // the hub's «شغّل المجسّم» link: one tap, also on phones

  function fail(why, e) {
    console.warn("viewer", why, e);
    host.innerHTML = `<div class="poster"><p class="err">تعذّر تشغيل العرض ثلاثي الأبعاد على هذا الجهاز (${why === "webgl" ? "WebGL غير متاح" : "خطأ أثناء التحميل"}). قائمة القطع أدناه تعمل دائماً.</p><p style="text-align:center"><button class="btn" onclick="location.reload()">أعد المحاولة</button></p></div>`;
  }

  async function init() {
    const PARTS = Object.fromEntries(JSON.parse(host.dataset.parts).map(([id, ar, en, ata, group, schematic, fn, approx]) => [id, { id, ar, en, ata, group, schematic, fn, approx }]));
    let QUAL = "auto"; try { QUAL = localStorage.getItem("birjis-v3d-q") || "auto"; } catch {}   /* storage can be blocked (a sandboxed frame, a private window) */ const level = QUAL === "auto" ? (PHONE ? "low" : "high") : QUAL;
    const canvas = document.createElement("canvas");
    let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: level !== "low", alpha: false, powerPreference: "high-performance" }); } catch (e) { return fail("webgl", e); }
    if (!renderer.getContext()) return fail("webgl");
    // sharpness: never above 1.5 on a phone and 2 on a desktop. A chosen level keeps its own value (low 1, medium 1.5, high the ceiling); «تلقائي» starts
    // from its level's value and follows the device while it draws (pace(), below): down when frames are slow, up to the ceiling when they are quick
    const DPR = devicePixelRatio || 1, PRCAP = PHONE ? 1.5 : 2; let pr = Math.min(DPR, PRCAP, level === "low" ? 1 : level === "medium" ? 1.5 : 2);
    renderer.setPixelRatio(pr);
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.localClippingEnabled = true;
    const TONES = { neutral: THREE.NeutralToneMapping, aces: THREE.ACESFilmicToneMapping, agx: THREE.AgXToneMapping };
    const tone = (name, exposure) => { renderer.toneMapping = TONES[name]; renderer.toneMappingExposure = exposure; scene.traverse((o) => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; }); req(); };
    renderer.toneMapping = TONES.aces; renderer.toneMappingExposure = 1;   // chosen by picture against AgX (docs/cessna-3d-decisions.md)

    host.innerHTML = `<div class="vwrap" id="vwrap"><div class="vstage"><div class="vlost" hidden role="alert"><p>توقّف العرض ثلاثي الأبعاد مؤقتاً: أخذ المتصفح ذاكرة الرسم من هذه الصفحة، وهذا يحدث عادةً بعد تركها في الخلفية. يرجع وحده خلال ثوانٍ في أغلب الأحيان، وقائمة القطع أسفل العرض تعمل دائماً.</p><button type="button" class="btn vretry">أعد تشغيل العرض</button></div></div>
<div class="vbar" role="toolbar" aria-label="أدوات المجسّم">
 <button data-a="reset" title="إعادة الضبط" aria-label="إعادة الضبط">⟲</button><button data-a="explode" aria-pressed="false" title="تفكيك">✣</button>
 <button data-a="xray" aria-pressed="false" title="داخل الطائرة (أشعة سينية)">◍</button><button data-a="cut" aria-pressed="false" title="مقطع">◧</button>
 <button data-a="play" aria-pressed="false" title="تشغيل كل الحركات">▶</button><button data-a="flow" aria-pressed="false" title="تدفق الهواء">≋</button>
 <button data-a="lab" aria-pressed="false" title="مختبر المحرك">⚙</button>${LINK.cockpit ? `<a class="vlink" href="${escH(LINK.cockpit)}" title="داخل الطائرة: القمرة التفاعلية" aria-label="داخل الطائرة: القمرة التفاعلية">⌖</a>` : ""}<button data-a="more" aria-expanded="false" title="المزيد">⋯</button><button data-a="full" title="ملء الشاشة">⛶</button></div>
<div class="vmore" hidden>
 <label>زاوية العرض<select data-s="view"><option value="general">عامة</option><option value="front">من الأمام</option><option value="side">من الجانب</option><option value="top">من الأعلى</option><option value="inside">داخل الطائرة</option></select></label>
 <label>نظام<select data-s="system"><option value="">كل الطائرة</option>${Object.keys(SYS).map((k) => `<option value="${k}">${SYSNAME[k]}</option>`).join("")}</select></label>
 <label>البيئة<select data-s="env"><option value="light">خلفية فاتحة</option><option value="studio">استوديو</option><option value="hangar">الهنجر</option><option value="sky">في الجو</option></select></label>
 <label>الطلاء<select data-s="paint">${PAINTS.map((p, i) => `<option value="${i}">${p[0]}</option>`).join("")}</select></label>
 <label>جولة موجّهة<select data-s="tour"><option value="">—</option>${TOURS.map((t) => `<option value="${t.id}">${t.title}</option>`).join("")}</select></label>
 <label>الجودة<select data-s="q"><option value="auto">تلقائي</option><option value="low">منخفضة</option><option value="medium">متوسطة</option><option value="high">عالية</option></select></label>
 <label>قطعة<select data-s="pick"><option value="">اختر قطعة…</option>${Object.values(PARTS).map((p) => `<option value="${p.id}">${p.ar}</option>`).join("")}</select></label></div>
<div class="vlook" role="group" aria-label="طريقة عرض القطعة" hidden><button type="button" data-l="real" aria-pressed="false"><i aria-hidden="true"></i>الشكل الحقيقي</button><button type="button" data-l="place" aria-pressed="true"><i aria-hidden="true"></i>مكانها بالأصفر</button></div>
<p class="vnote" hidden>رسم من المجسّم بألوان مواد تقريبية، وليس صورة كاميرا</p>
<input class="vcut" type="range" min="0" max="100" value="50" hidden aria-label="موضع المقطع">
<div class="vcard" hidden role="dialog" aria-live="polite"></div><div class="vtour" hidden></div>
<p class="vhint">اسحب للتدوير · اضغط على أي جزء · <span class="vq"></span></p></div>`;
    const wrap = host.querySelector(".vwrap"), stage = host.querySelector(".vstage"), card = host.querySelector(".vcard"), tourBox = host.querySelector(".vtour"), cutR = host.querySelector(".vcut");
    stage.append(canvas); canvas.tabIndex = 0; canvas.setAttribute("aria-label", "مجسّم سيسنا 172 ثلاثي الأبعاد. الأسهم للتدوير، + و − للتكبير. اختر قطعة من قائمة «قطعة» في «المزيد».");
    host.querySelector('[data-s="q"]').value = QUAL; host.querySelector(".vq").textContent = "الجودة: " + { low: "منخفضة", medium: "متوسطة", high: "عالية" }[level];
    const labels = new CSS2DRenderer(); labels.domElement.className = "vlabels"; stage.append(labels.domElement);

    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.03, 200);
    // image-based light: one environment map per environment, made from a code-built scene the first time it is chosen (envs.js)
    let pm = new THREE.PMREMGenerator(renderer); const envRT = {};
    const envMap = (e) => { if (!envRT[e]) { pm = pm || new THREE.PMREMGenerator(renderer); envRT[e] = makeEnv(pm, e); if (Object.keys(envRT).length === Object.keys(ENVS).length) { pm.dispose(); pm = null; } } return envRT[e].texture; };
    const hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 0.2), sun = new THREE.DirectionalLight(0xffffff, 1.5); scene.add(hemi, sun);
    const M = buildC172(); scene.add(M.root); const P = M.parts, mats = M.materials;
    // the small parts (viewer/parts/): drawn when they are big enough on the screen (small() below), and never part of the painted skin's sheet
    const SMALL = Object.values(P).filter((g) => g.userData.detail), NEW = Object.values(P).filter((g) => g.userData.detail !== undefined), TWINS = M.twins || [];
    for (const g of [...NEW, ...TWINS.map((x) => x[1])]) for (const o of g.children) if (o.isMesh && o.material === mats.paint) o.material = mats.plate;
    // ---- materials by quality level (the model's own are plain standard materials, the same on the app's older three.js)
    const swap = (old, neu) => { M.root.traverse((o) => { if (o.isMesh && o.material === old) o.material = neu; }); old.dispose(); return neu; };
    // the body paint and its two stripes: a clear coat over the colour on medium and high; on low the plain material, a little glossier
    for (const k of ["paint", "stripe", "stripe2"]) { const o = mats[k];
      if (level === "low") o.roughness = 0.28; else mats[k] = swap(o, new THREE.MeshPhysicalMaterial({ name: o.name, color: o.color, roughness: 0.5, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.07 })); }
    // the wing tips are moulded plastic in the body colour: no clear coat
    mats.plate.color.copy(mats.paint.color); mats.plastic = new THREE.MeshStandardMaterial({ name: "plastic", color: mats.paint.color, roughness: 0.55, metalness: 0 }); P.wingtip.traverse((o) => { if (o.isMesh && o.material === mats.paint) o.material = mats.plastic; });
    // the glass: an ordinary see-through material that mirrors the environment (its reflection is kept strong although the pane is faint)
    Object.assign(mats.glass, { roughness: 0.03, metalness: 0, opacity: 0.42 }); mats.glass.color.set(0x1a2733);
    const controls = new OrbitControls(camera, canvas); controls.enableDamping = !RM; controls.dampingFactor = 0.08; controls.minDistance = 2.2; controls.maxDistance = 24; controls.maxPolarAngle = Math.PI * 0.58; controls.target.set(-1.3, 1.0, 0);
    camera.position.set(8.8, 4.8, -12.2);
    // keep the base pose of every part (for explode and tours), and its explode direction in its parent's own frame (the rudder hangs in a group turned to its swept hinge)
    M.root.updateMatrixWorld(true);
    for (const g of Object.values(P)) { g.userData.base = g.position.clone(); g.userData.ex = new THREE.Vector3(...g.userData.explode).applyQuaternion(g.parent.getWorldQuaternion(new THREE.Quaternion()).invert()); }
    // the drawn detail of the painted skin (detail.js): panel joints and rivet rows painted once on a canvas. Low: the lines alone on a small sheet;
    // medium: with their relief (a normal map); high: the same on a sheet twice as fine
    const detail = skinDetail(M.root, P, [mats.paint, mats.stripe, mats.stripe2], { size: level === "high" ? 2048 : 1024, relief: level !== "low", anisotropy: level === "low" ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy()) });
    // inside parts are hidden until X-ray, a system, the cutaway or the lab; the seats and the two control wheels stay, they show through the windows
    const rest = (g) => !!g.userData.seen, eng = M.groups.engine; Object.values(P).forEach((g) => { if (g.userData.internal) g.visible = rest(g); });
    const SHELL = [mats.paint, mats.stripe, mats.stripe2, mats.glass, mats.plastic, mats.plate, mats.liner]; const WORN = new Set(SHELL); M.root.traverse((o) => { if (o.isMesh && !o.userData.fx) WORN.add(o.material); }); const own = (m) => (m.userData.o ||= { opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite }); WORN.forEach(own);   // every material of the aircraft, and how it is when nothing fades it

    // ---- render on demand
    // a picture is drawn only when something changed (need) or moves; after half a second with nothing to do the frame loop stops, and req() starts it again
    let hook = null, drawn = false, need = true, busy = 0, anim = { prop: false, surfaces: false, flow: false, lab: false, fuel: false };
    const mode = { xray: false, cut: false, explode: false, system: "", iso: null, tour: null, lab: false, inside: false };   // what is on (see «modes» below); here, so the ground and the baked shade can ask it from the start
    let raf = 0, inFrame = false, lastT = 0, idle = 0, gone = false, ready = false;   // ready: everything the loop reads exists (set where the loop starts, at the end)
    const wake = () => { if (ready && !raf && !inFrame && !gone) raf = requestAnimationFrame(frame); }, req = () => { need = true; idle = 0; wake(); };
    controls.addEventListener("change", req);
    let composer = null, outline = null;
    if (level === "high") { try { const [{ EffectComposer }, { RenderPass }, { OutlinePass }, { OutputPass }] = await Promise.all([import("three-v2/examples/jsm/postprocessing/EffectComposer.js"), import("three-v2/examples/jsm/postprocessing/RenderPass.js"), import("three-v2/examples/jsm/postprocessing/OutlinePass.js"), import("three-v2/examples/jsm/postprocessing/OutputPass.js")]);
      composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera)); outline = new OutlinePass(new THREE.Vector2(2, 2), scene, camera); outline.edgeStrength = 4; outline.edgeThickness = 1.2; outline.visibleEdgeColor.set(0xffb23e); outline.hiddenEdgeColor.set(0x7a4f12); composer.addPass(outline); composer.addPass(new OutputPass()); } catch (e) { composer = null; } }
    function size() { const w = stage.clientWidth, h = stage.clientHeight || Math.round(w * 0.62); renderer.setSize(w, h, false); labels.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); composer?.setSize(w, h); outline?.resolution.set(w, h); req(); }
    const ro = new ResizeObserver(size); ro.observe(stage); size();

    // ---- environments and the contact shadow
    // backgrounds: a top-to-bottom gradient kept as linear half-float data, so it is tone mapped like the rest of the picture on every
    // quality level (an sRGB background skips tone mapping when drawn directly but not through the «high» composer) and never bands
    const grad = (a, b) => { const N = 64, d = new Uint16Array(N * 4), top = new THREE.Color(a), bot = new THREE.Color(b), h = THREE.DataUtils.toHalfFloat;
      for (let i = 0; i < N; i++) { const c = bot.clone().lerp(top, i / (N - 1)); d.set([h(c.r), h(c.g), h(c.b), h(1)], i * 4); }
      const t = new THREE.DataTexture(d, 1, N, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true; return t; };
    const pale = new THREE.Color().setRGB(0.8455, 1.1322, 1.638) /* comes out of the tone mapping as #dfe6ee, the app's own backdrop */, BG = { light: grad(pale, pale), studio: grad("#2b2d35", "#101013"), hangar: grad("#3a3e46", "#1d1e21"), sky: grad("#4f8fdc", "#dcecfb") };
    const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.95 })); floor.position.y = -0.002; scene.add(floor);
    const hangar = new THREE.Group(); { const g = new THREE.GridHelper(28, 28, 0x3a3d44, 0x26282d); g.position.y = 0.001; hangar.add(g); const wallM = new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.9, side: THREE.BackSide });
      const w = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 9, 32, 1, true, Math.PI * 0.15, Math.PI * 1.1), wallM); w.position.y = 4.4; hangar.add(w);
      for (let i = -2; i <= 2; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 6), new THREE.MeshBasicMaterial({ color: 0xfff2d6 })); l.position.set(i * 3, 8.6, 0); hangar.add(l); } }
    hangar.visible = false; scene.add(hangar);
    const clouds = new THREE.Group(); { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.8 })); const a = (i / 26) * Math.PI * 2; s.position.set(Math.cos(a) * (18 + (i % 5) * 3), -3 + (i % 4) * 2.5, Math.sin(a) * (18 + (i % 3) * 4)); s.scale.setScalar(6 + (i % 4) * 2); clouds.add(s); } }
    clouds.visible = false; scene.add(clouds);
    const shadowM = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }); const shadow = new THREE.Mesh(new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), shadowM); shadow.position.set(-1.4, 0.003, 0); scene.add(shadow);
    // the shadow on the ground and the occlusion baked into the skin (shade.js): made on the graphics card and kept in textures; the shadow is drawn again only when the parts move apart or come back
    const notAircraft = [floor, hangar, clouds, shadow], skin = [mats.paint, mats.stripe, mats.stripe2], shade = makeShade(renderer, scene, M.root, { hide: notAircraft, ground: { x: -1.4, size: 14 } });
    // it is the aircraft's shadow: never made from the engine lab's picture (the engine alone, enlarged, in the air; it is made when the lab closes), and
    // made with the whole aircraft while a part is shown alone, so «أظهر الكل» finds it right
    let shadowStale = false;
    function contactShadow() { if (mode.lab) { shadowStale = true; return; } shadowStale = false; const iso = mode.iso; if (iso) { mode.iso = null; show(); }
      try { shadowM.map = shade.shadow(); } finally { if (iso) { mode.iso = iso; show(); } } req(); }
    // the occlusion is baked with the aircraft whole and at rest, whatever the page shows at that moment (a lesson's link can open it taken apart)
    const atRest = (f) => { const keep = Object.values(P).map((g) => [g, g.position.clone(), g.visible]); for (const [g] of keep) { g.position.copy(g.userData.base); g.visible = (!g.userData.internal || rest(g)) && !g.userData.detail; } M.root.updateMatrixWorld(true);
      try { f(); } finally { for (const [g, p, v] of keep) { g.position.copy(p); g.visible = v; } M.root.updateMatrixWorld(true); } };
    // parts taken apart or shown alone do not carry their neighbours' shade (a selected part wears a copy of its material, so the meshes are walked too)
    const shaded = () => { const k = mode.explode || mode.iso ? 0 : 1; skin.forEach((m) => (m.aoMapIntensity = k)); M.root.traverse((o) => { if (o.isMesh && o.material.aoMap) o.material.aoMapIntensity = k; }); };
    // the floor and the shadow on the ground follow both the environment and the engine lab (the lab shows the engine alone, in the air)
    let envNow = "light"; const ground = () => { floor.visible = envNow === "studio" && !anim.lab; shadow.visible = envNow !== "sky" && !anim.lab; };
    function setEnv(e) { const E = ENVS[e]; envNow = wrap.dataset.env = e; scene.background = BG[e]; shadowM.opacity = e === "light" ? 0.42 : 1; hangar.visible = e === "hangar"; clouds.visible = e === "sky"; ground();
      scene.environment = envMap(e); scene.environmentIntensity = E.ibl; mats.glass.envMap = scene.environment; mats.glass.envMapIntensity = E.ibl * 2.4; mats.glass.needsUpdate = true; hemi.color.set(E.hemi[0]); hemi.groundColor.set(E.hemi[1]); hemi.intensity = E.hemi[2]; sun.color.set(E.sun[0]); sun.intensity = E.sun[1]; sun.position.set(...E.sun[2]); req(); }
    setEnv("light"); contactShadow();   // the pale backdrop is the owner's choice (2026-12-27): a small part stands out on it
    // the occlusion: medium and high. The shade is soft, so a 512 sheet is enough on both; high looks from twice as many directions. It starts once the page has
    // settled (the scroll to the stage, the first pictures) and takes two directions a frame; the picture is drawn again only when the sheet is ready.
    // A new sheet comes with its shade switched on (shade.js), so shaded() says again whether it shows (not while the parts are apart or one is shown alone)
    let aoFrom = Infinity; const bake = (wait) => { if (level !== "low" && shade.occlusion(detail.meshes, skin, { dirs: level === "high" ? 64 : 32, pose: atRest })) { aoFrom = performance.now() + wait; setTimeout(req, wait + 50); shaded(); } }; bake(1200);

    // ---- cut faces (cutaway) are tinted: the shell materials get a back-face colour
    // the plane keeps the far half, so the side opened is the one the general and side views look at, and it starts where the slider stands
    const cutAt = () => -0.7 + (cutR.value / 100) * 1.6, cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -cutAt());
    for (const m of SHELL) m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", "#include <dithering_fragment>\n if(!gl_FrontFacing) gl_FragColor.rgb = vec3(1.0,0.62,0.2)*0.55;"); };
    // what sits on the skin goes with it under the cut: the lights, the antennas, the seams and the small inlets wear materials of their own (a lamp, the dark
    // one the cabin shares), so the plane that opened the skin left them standing in the air (the beacon was an orange dot over the cut: the picture boards).
    // The dark ones get a copy of the dark material that only they wear; the gear, the propeller, the tubes and the cabin's parts stay whole as before
    const ON_SKIN = /^(beacon|tail_light|nav_light_[lr]|strobes|landing_lights|antennas_body|elt_whip|gps_antenna|fuselage_seams|door_seams|air_inlets|stall_warning_inlet)$/;
    const skinDark = mats.dark.clone(); M.root.traverse((o) => { if (o.isMesh && ON_SKIN.test(o.name) && o.material === mats.dark) o.material = skinDark; }); WORN.add(skinDark);
    const CUT = [...SHELL, mats.light_red, mats.light_green, mats.light_white, skinDark];

    // ---- selection, hover, labels
    const fuelLine = M.root.getObjectByName("fuel_lines"); let fuelMat = null;   // the flowing fuel line's own material (animations, below)
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let selected = null, hovered = null, veiled = false /* everything but the inside part chosen is faded (ghost, below) */;
    const tag = document.createElement("div"); tag.className = "vlabel"; tag.style.transitionProperty = "none"; /* its place is measured right after it is set: reduced motion gives every element a very short transition */ const labObj = new CSS2DObject(tag); labObj.center.set(0.5, 1.12); labObj.visible = false;   // the name stands over the part, not on it
    scene.add(labObj);
    const menu = (k, v) => { const e = host.querySelector(`.vmore [data-s="${k}"]`); if (e) e.value = v; };   // a menu shows what is on, also when a tour, a click in the picture or reset changed it (choosing the option it already shows would do nothing)
    const partOf = (o) => { while (o && !o.userData.part_id) o = o.parent; return o?.userData.twin ? P[o.userData.part_id] : o; };
    // a small part is drawn when it is at least so many pixels across, or when it (or what carries it) is the part chosen, linked or shown alone; the left node of a
    // pair does what the right one does, mirrored. Once before each picture
    const sc = new THREE.Vector3(), ROWS = SMALL.map((g) => { let n = 0; for (const q of [g, ...TWINS.filter((x) => x[0] === g).map((x) => x[1])]) for (const o of q.children) if (o.isMesh) n++; return { g, n, z: g.userData.focus[3], at: new THREE.Vector3(), near: false, on: false }; });
    for (const g of SMALL) { g.updateWorldMatrix(true, true); const q = g.userData.focus; g.userData.at = g.worldToLocal(new THREE.Vector3(...q)); g.userData.on = !g.userData.internal || rest(g); }
    function small() { const k = stage.clientHeight / (2 * Math.tan((camera.fov * Math.PI) / 360)), near = (g) => { for (let x = g; x; x = partOf(x.parent)) if (x === selected || linked.has(x) || (mode.iso && x === P[mode.iso])) return true; return false; };
      const L = ROWS.filter((r) => { if (!r.g.userData.on) { r.g.visible = false; return false; } r.near = near(r.g); r.at.copy(r.g.userData.at).applyMatrix4(r.g.matrixWorld); return true; }); chooseSmall(L, camera, k, sc); for (const r of L) r.g.visible = r.on;
      for (const [g, t] of TWINS) { t.visible = g.visible; t.position.set(g.position.x - g.userData.base.x, g.position.y - g.userData.base.y, g.userData.base.z - g.position.z); } }
    const visibleChain = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
    // highlights. A lit mesh wears a private copy of its material; `glow` keeps the material under it. Which light a mesh wears is worked out in one place
    // from everything that asks for one (the part chosen, the part under the pointer, the parts of a tour step or of a lesson link, the system picked), the
    // nearest part first: a pointer that leaves a part gives back the light that was there before it, and a parent's light never wipes its child's
    const glow = new Map(), AMBER = new THREE.Color().setRGB(0.86, 0.27, 0.004), LIT = { sel: [AMBER.getHex(), 0.42], hov: [0x6fe3f5, 0.25] }, linked = new Set();
    const base = (o) => glow.get(o) || o.material, setBase = (o, m) => { if (glow.has(o)) glow.set(o, m); else o.material = m; };
    // the chosen, hovered and linked lights cover the parts mounted in that part; the system's colour is the mesh's own part's only (an oil filter on the
    // engine is an oil part, an aileron on the wing a control surface)
    function lightOf(o) { const own = partOf(o);
      for (let g = own; g; g = partOf(g.parent)) { if (g === selected || (g !== hovered && linked.has(g))) return LIT.sel; if (g === hovered) return LIT.hov; }
      return own && mode.system && own.userData.system === mode.system ? [new THREE.Color(SYS[mode.system]).getHex(), 0.35] : null; }
    // force: the materials under the lights have changed (see-through shell, cutaway, paint, environment, the lab's casing), so every copy is made again from them
    function relight(force) { M.root.traverse((o) => { if (!o.isMesh || o.userData.fx) return; const b = base(o), L = "emissive" in b ? lightOf(o) : null /* basic materials (the flowing fuel line) have no emissive */, key = L ? L[0] + ":" + L[1] : "";
        if ((!force && key === (o.userData.lit || "")) || (!L && !glow.has(o))) return;
        if (glow.has(o)) { o.material.dispose(); o.material = b; glow.delete(o); o.renderOrder = 0; } o.userData.lit = key; if (!L) return;
        const m = b.clone(), sel = L === LIT.sel; o.renderOrder = 0;
        if (sel) { const q = own(b), faded = b.opacity < q.opacity;   // the part asked for is solid whatever is faded round it, and wears a plain strong amber: a glow alone cannot tint white paint. The skin alone stays see-through in the inside view, or it would hide what is in it
          m.opacity = !faded || veiled || (mode.iso && selected?.userData.internal) /* a sheet of the skin shown alone hides nothing */ ? q.opacity : Math.min(q.opacity, 0.48); m.transparent = q.transparent || veiled || m.opacity < 1; m.depthWrite = m.opacity === q.opacity ? q.depthWrite : false; if (veiled || faded) o.renderOrder = 6; }   // drawn after the faded ones, so no grey veil lies over its colour
        if (sel && b !== mats.glass) { m.color.copy(AMBER); m.metalness = 0; m.roughness = Math.max(m.roughness, 0.6); if (m.clearcoat) m.clearcoat = 0; } else if (sel && own(b).color) m.color.copy(own(b).color); m.clippingPlanes = b.clippingPlanes /* the same plane, not a copy of it: the cut follows the slider */; if (Object.hasOwn(b, "onBeforeCompile")) m.onBeforeCompile = b.onBeforeCompile;
        m.emissive = new THREE.Color(L[0]); m.emissiveIntensity = L[1]; glow.set(o, b); o.material = m; }); req(); }
    function pick(cx, cy) { const r = canvas.getBoundingClientRect(); ptr.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, camera);
      const ghost = mode.xray || mode.system || mode.cut; const all = ray.intersectObjects(M.root.children, true).filter((h) => h.object.isMesh && !h.object.userData.fx /* the turning propeller's faint disc is not a thing to click */ && visibleChain(h.object)
        && !(mode.cut && CUT.includes(glow.get(h.object) || h.object.material) && cutPlane.distanceToPoint(h.point) < 0) /* a light or an antenna the cut took away is not there to click */), hits = all.filter((h) => !(ghost && SHELL.includes(glow.get(h.object) || h.object.material)));
      const asked = all.find((x) => solid(x.object)), own1 = asked && { g: partOf(asked.object), point: asked.point };
      if (veiled && own1) return own1;   // the part chosen shows through the faded ones, so a click on it is a click on it
      // a click goes through what the eye goes through: a window pane in front of a cabin part that shows through it (the seats, the control wheels,
      // the displays), and in the engine lab the see-through casing in front of the parts moving inside it. With nothing of that behind, the pane or the casing is chosen
      let first = null, through = "";
      for (const h of hits) { const g = partOf(h.object); if (!g) continue; const hit = { g, point: h.point }; first = first || hit;
        if (mode.lab && h.object.userData.solid) { through = "casing"; continue; }
        if (!through && (glow.get(h.object) || h.object.material) === mats.glass) { through = "pane"; continue; }
        if (through === "pane" && !(g.userData.seen || g === P.g1000_displays_gi275)) return first;
        return hit; }
      return first || (mode.iso ? own1 : null) || null; }   // a sheet of the skin shown alone in the inside view: the skin is not there to click, but this one was asked for
    function label(g, point) { const p = PARTS[g.userData.part_id]; if (!p) return; tag.innerHTML = `<b>${p.ar}</b><small dir="ltr">${p.en}</small>`; const b = ownBox(g), c = b.getCenter(new THREE.Vector3()).setY(b.max.y);
      // a part of several pieces (the grips of the two control wheels, the bolts of both wings): the name stands on the piece the camera goes to, not in the empty middle between them
      const z = g.userData.at ? g.userData.focus[3] : 0; if (z && b.getSize(new THREE.Vector3()).length() > z * 1.5) { g.updateWorldMatrix(true, false); c.copy(g.userData.at).applyMatrix4(g.matrixWorld); c.y = Math.min(b.max.y, c.y + z * 0.3); }
      labObj.position.copy(point || c); labObj.visible = true; req(); }
    function select(id, { focus = true } = {}) {
      lookOff = false;   // another part: shown the way the reader chose
      selected = id ? P[id] : null; menu("pick", id || ""); if (outline) outline.selectedObjects = selected ? [selected] : [];
      if (!selected) { card.hidden = true; labObj.visible = false; show(); relight(); return; }
      room([selected]);
      // an inside part chosen from the list (focus) opens the inside view, as it always did; one clicked in the picture is already seen, and stays as it is
      if (selected.userData.internal && !mode.xray && !mode.cut && !mode.lab && (focus || !visibleChain(selected))) setMode("xray", true); else show();
      relight(); label(selected); showCard(id); if (focus) fit([selected]); window.dispatchEvent(new CustomEvent("birjis:part", { detail: id }));
      try { const p = JSON.parse(localStorage.getItem("birjis-v2-progress") || "null") || { lessons: {}, parts: [], badges: [], days: [] }; if (!p.parts.includes(id)) { p.parts.push(id); localStorage.setItem("birjis-v2-progress", JSON.stringify(p)); } } catch {}
    }
    // the floating label never shows through the open part card, at any size and after a rotation: checked by geometry after every render
    // (the label renderer sets display on each render, so a label that no longer touches the card shows again; desktop labels away from it stay)
    function unclutter() { if (tag.style.display === "none") return; tag.style.marginTop = "0"; let a = tag.getBoundingClientRect();
      { const S = stage.getBoundingClientRect(), top = (tourBox.hidden ? (lookBar.hidden ? S.top : lookBar.getBoundingClientRect().bottom) : Math.max(S.top, tourBox.getBoundingClientRect().bottom)) + 4, b = labObj.visible ? top - a.top : 0; if (b > 0 && a.bottom > S.top - 40) { tag.style.marginTop = Math.round(b) + "px"; a = tag.getBoundingClientRect(); } }   // a name near the top edge, or under the tour's box, comes down to where it can be read
      if (card.hidden) return; const c = card.getBoundingClientRect();
      if (a.width && a.left < c.right && a.right > c.left && a.top < c.bottom && a.bottom > c.top) tag.style.display = "none"; }
    function showCard(id) { const p = PARTS[id];
      card.innerHTML = `<button class="x" aria-label="إغلاق">×</button><h3>${p.ar}</h3><p class="muted" dir="ltr" style="text-align:end">${p.en} · ATA ${p.ata}</p>${p.schematic || P[id].userData.schematic ? '<span class="chip">تخطيطي</span> ' : ""}${p.approx ? approxChip(true) + " " : ""}<span class="chip" style="--c:${SYS[P[id].userData.system] || "#888"}">${SYSNAME[P[id].userData.system] || ""}</span>
${p.fn ? `<p>${escH(p.fn)}</p>` : ""}<div class="toolbar"><a class="btn" href="${escH(LINK.part(id))}">البطاقة الكاملة</a><button class="btn ghost" data-c="iso">${mode.iso ? "أظهر الكل" : "اعزلها"}</button><button class="btn ghost" data-c="lift">فكّ القطعة</button>${LINK.ask ? `<a class="btn ghost" href="${escH(LINK.ask(id))}">اسأل ميسلون</a>` : ""}</div>`;
      card.hidden = false; card.querySelector(".x").onclick = () => select(null); card.querySelector('[data-c="iso"]').onclick = () => { lookOff = true; isolate(mode.iso ? null : id); }; card.querySelector('[data-c="lift"]').onclick = () => { lookOff = true; lift(id); }; }
    // ---- the two ways of showing the chosen part (the owner's choice, 2026-12-27): «الشكل الحقيقي», the part alone and close in the colours of what it is made of
    // (look.js), and «مكانها بالأصفر», strong amber in its place, as everything above draws it. The choice is kept ("birjis-look", the app's key too) and holds for the
    // next part. What acts on the aircraft (the tool bar, a menu, taking the part off, showing it alone, a link with several parts) shows the aircraft until one of the
    // two buttons is pressed or another part is chosen
    const lookBar = host.querySelector(".vlook"), lookNote = host.querySelector(".vnote"), lookPtr = new Map(); let look = null, lookOn = "", lookKey = "", lookOff = false, lookFree = 0 /* how far it still turns by itself */, lookReal = false; try { lookReal = localStorage.getItem("birjis-look") === "real"; } catch {}
    lookBar.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; lookReal = b.dataset.l === "real"; lookOff = false; try { localStorage.setItem("birjis-look", lookReal ? "real" : "place"); } catch {} req(); });
    const lookList = (g) => { const L = []; atRest(() => g.traverse((o) => { if (!o.isMesh || o.userData.fx) return; const q = partOf(o); if (q !== g && q.userData.internal && !g.userData.internal && !makeLook.whole(g.userData.part_id)) return;
      const b = o.userData.solid || base(o); L.push([o.geometry, o.matrixWorld.clone(), { name: b.name, color: b.userData.o?.color || b.color, roughness: b.roughness ?? 0.6, metalness: b.metalness ?? 0, emissive: b.emissive, emissiveIntensity: b.emissiveIntensity }, q.userData.part_id]); })); return L; };
    function lookTick() { const can = !!selected && !mode.lab && !mode.tour && !mode.cut, id = can && lookReal && !lookOff && !stage.classList.contains("vgone") ? selected.userData.part_id : "", key = id && id + "|" + (own(mats.paint).color || mats.paint.color).getHexString();
      if (key !== lookKey) { lookKey = key; const was = lookOn; lookOn = "";
        if (id) { try { look ||= makeLook(renderer); look.set(key, lookList(selected), 2); if (look.part === key) lookOn = id; } catch (e) { console.warn("look", e); look?.clear(); } } else look?.clear();
        if (!was !== !lookOn) { pT = pSum = pN = slow = 0; if (lookOn) { prAir = pr; if (QUAL === "auto" && prLook && prLook < pr) setPx(prLook); } else { prLook = pr; setPx(prAir); } }   // the part's pictures step down on their own; the aircraft gets its sharpness back
        if (lookOn && lookOn !== was) lookFree = RM ? 0 : Math.PI * 2; if (!was !== !lookOn) { wrap.classList.toggle("vreal", !!lookOn); size(); }   /* on a phone its picture is taller and the card shorter (base.css) */ lookPtr.clear(); controls.enabled = !lookOn; labels.domElement.style.visibility = lookOn ? "hidden" : ""; canvas.style.cursor = "grab"; need = true; }
      if (lookBar.hidden !== !can) lookBar.hidden = !can; lookNote.hidden = !lookOn; lookBar.children[0].setAttribute("aria-pressed", String(!!lookOn)); lookBar.children[1].setAttribute("aria-pressed", String(!lookOn)); }
    // what lies over the picture's edges, in pixels: the buttons above, the tool bar below, the card at a side or (on a phone) below. The part is framed in what is left
    function lookPad() { const S = stage.getBoundingClientRect(), r = (e) => e.getBoundingClientRect(), p = [Math.max(r(lookBar).bottom, !lookNote.hidden && r(lookNote).top < S.top + S.height * 0.4 ? r(lookNote).bottom : 0) - S.top + 4, 0, S.bottom - r(host.querySelector(".vbar")).top + 22, 0];
      if (!card.hidden) { const c = r(card); if (c.width > S.width * 0.7) p[2] = Math.max(p[2], S.bottom - c.top + 8); else if (c.left + c.right > S.left + S.right) p[1] = S.right - c.left + 4; else p[3] = c.right - S.left + 4; }
      return p.map((v) => Math.max(0, Math.round(v))); }
    { const gap = () => { const [a, b] = [...lookPtr.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
      canvas.addEventListener("pointerdown", (e) => { if (!lookOn) return; lookFree = 0; lookPtr.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch {} });
      canvas.addEventListener("pointermove", (e) => { const q = lookOn && lookPtr.get(e.pointerId); if (!q) return; const d = lookPtr.size > 1 ? gap() : 0, dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; if (d) look.by(d / Math.max(1, gap())); else look.turn(dx, dy); req(); });
      for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, (e) => lookPtr.delete(e.pointerId));
      canvas.addEventListener("wheel", (e) => { if (!lookOn) return; e.preventDefault(); lookFree = 0; look.by(Math.exp(e.deltaY * 0.0012)); req(); }, { passive: false }); }
    let down = null; canvas.addEventListener("pointerdown", (e) => (down = lookOn ? null : [e.clientX, e.clientY]));
    canvas.addEventListener("pointerup", (e) => { if (lookOn || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const h = pick(e.clientX, e.clientY); if (mode.tour) return; select(h ? h.g.userData.part_id : null, { focus: false }); if (h) label(h.g, h.point); });
    let hvT = 0; if (!PHONE) canvas.addEventListener("pointermove", (e) => { if (lookOn || e.buttons || performance.now() - hvT < 60) return; hvT = performance.now(); const h = pick(e.clientX, e.clientY), g = h?.g || null;
      if (g !== hovered) { hovered = g; relight(); canvas.style.cursor = g ? "pointer" : "grab"; if (!selected && g) label(g, h.point); else if (!selected) { labObj.visible = false; } req(); } });
    if (!PHONE) canvas.addEventListener("pointerleave", () => { if (!hovered) return; hovered = null; relight(); if (!selected) labObj.visible = false; });   // the pointer left the picture: nothing is under it

    // ---- camera
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2); const tweens = new Set();
    let framed = null;   // the camera move a lesson link with mode=explode waits for: made once the parts have moved apart, where they end up
    function tween(ms, f, done) { if (RM || ms <= 0) { f(1); done?.(); req(); return; } const t0 = performance.now(), tw = { f, done, t0, ms }; tweens.add(tw); wake(); }
    function flyTo(pos, target, ms = 900) { const p0 = camera.position.clone(), t0 = controls.target.clone(); tween(ms, (k) => { camera.position.lerpVectors(p0, pos, k); controls.target.lerpVectors(t0, target, k); controls.update(); }); }
    // on a phone the part card (at the foot) and the tour box (at the top) cover much of the stage: a part is framed in the part left between them
    function open() { const vr = wrap.classList.contains("vreal"); wrap.classList.remove("vreal"); const s = stage.getBoundingClientRect(); if (!s.height || s.width >= 720) { wrap.classList.toggle("vreal", vr); return null; } const y = (v) => Math.min(1, Math.max(0, (v - s.top) / s.height));
      const a = tourBox.hidden ? (selected && !mode.lab && !mode.cut ? y(s.top + 62) /* the two buttons */ : 0) : y(tourBox.getBoundingClientRect().bottom), b = y((card.hidden ? host.querySelector(".vbar") : card).getBoundingClientRect().top); wrap.classList.toggle("vreal", vr); /* measured as it is without the real look, which shows the card shorter and the picture taller */ return b - a > 0.15 ? [a, b] : null; }
    // the box of a part itself: the small parts that hang on it (an air vent on the heating, a drain under the belly) are parts of their own and do not make it bigger. The flight's ride height is measured on the fuselage's box
    function ownBox(g, b = new THREE.Box3()) { const v = new THREE.Vector3(); g.updateWorldMatrix(true, true);
      (function walk(o) { if (o !== g && o.userData.detail !== undefined) return; if (o.isMesh && !o.userData.fx) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); } o.children.forEach(walk); })(g); return b; }
    function fit(groups, k = 1.6) { const b = new THREE.Box3(); groups.forEach((g) => ownBox(g, b)); if (b.isEmpty()) return; const c = b.getCenter(new THREE.Vector3()); let r = Math.max(0.35, b.getSize(new THREE.Vector3()).length() / 2);
      let dir = camera.position.clone().sub(controls.target).normalize(), d = Math.min(18, Math.max(1.4, (r * k) / Math.sin((camera.fov * Math.PI) / 360))); const o = open(), one = groups.length === 1 && groups[0].userData.detail && !mode.lab ? groups[0] : null;
      // a small part: the camera goes close to one piece of it, from the side it comes off to (model.js closeUp)
      if (one) { one.updateWorldMatrix(true, false); c.copy(one.userData.at).applyMatrix4(one.matrixWorld); const q = closeUp(one); dir = new THREE.Vector3(...q.pos).sub(new THREE.Vector3(...q.target)); d = dir.length(); dir.normalize(); r = d * Math.sin((camera.fov * Math.PI) / 360) / k; if (dir.y < 0.1) controls.maxPolarAngle = Math.PI * 0.95; }
      const tiny = one ? Math.max(0.14, one.userData.focus[3] * 16) : Infinity;   // a hole or a pin of a few millimetres would be a dot of 5 pixels on a phone: near enough for it to be about 40 across
      if (!mode.inside && !mode.lab) controls.minDistance = one ? Math.min(d, tiny) * 0.5 : 2.2; if (o) d = Math.min(18, d * Math.max(1, 1.1 / (k * (o[1] - o[0])))); d = Math.min(d, tiny);
      if (o) {
        // a low part, or one seen from below, would need the camera under the ground to stand above the card: the camera looks from a little higher instead
        const s = (o[0] + o[1] - 1) * d * Math.tan((camera.fov * Math.PI) / 360), flat = Math.hypot(dir.x, dir.z) || 1, hx = dir.x / flat, hz = dir.z / flat;
        for (let e = Math.asin(dir.y); e < 1.05 && c.y + s * Math.cos(e) + d * Math.sin(e) < 0.3; ) { e += 0.03; dir.set(hx * Math.cos(e), Math.sin(e), hz * Math.cos(e)); }
        const up = dir.clone().cross(new THREE.Vector3(0, 1, 0).cross(dir)).normalize(), low = 0.3 - c.y - dir.y * d;
        const m = (o[0] + o[1] - 1) * d * Math.tan((camera.fov * Math.PI) / 360) * up.y; c.addScaledVector(up, Math.max(m, Math.min(0, low)) / up.y); }   // never under the ground
      // a phone on its side: the card stands beside the part, which is framed in the width that is left
      const S = stage.getBoundingClientRect(), cr = !o && S.height < 420 && !card.hidden ? card.getBoundingClientRect() : null;
      if (cr && cr.width < S.width * 0.6) { const right = cr.left - S.left > S.right - cr.right, mid = right ? (cr.left - S.left) / 2 : (cr.right - S.left + S.width) / 2, side = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
        c.addScaledVector(side, -((mid / S.width) * 2 - 1) * d * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect); }
      flyTo(c.clone().add(dir.multiplyScalar(d)), c); }
    const VIEWS = { general: [[8.8, 4.8, -12.2], [-1.3, 1.0, 0]], front: [[10, 1.6, 0], [0, 1.2, 0]], side: [[-1.4, 1.6, -12], [-1.4, 1.2, 0]], top: [[-1.5, 17, 0.01], [-1.5, 1, 0]], inside: [CABIN.eye, CABIN.look] };
    // a standard view is framed for the stage it is drawn on. On a tall phone stage the side view cut off the nose and the tail and the top view the wing
    // tips (the picture boards): where the aircraft as it is shown does not fit between the stage's edges and the tool bar, the camera steps back along the
    // same line and the picture moves so the aircraft sits in the middle of the free part. Where it fits (a desktop stage), the view is the one it always was
    const fitCam = new THREE.PerspectiveCamera(), FIT = 0.94;
    function fitView(p, t) {
      const r = stage.getBoundingClientRect(), bar = host.querySelector(".vbar").getBoundingClientRect(); if (!r.width || !r.height) return [p, t];
      const bot = Math.max(-FIT, Math.min(0, 1 - (2 * (bar.top - r.top - 6)) / r.height)), pts = [], c = new THREE.Vector3(); M.root.updateMatrixWorld(true);
      M.root.traverse((o) => { if (!o.isMesh || o.userData.fx || !visibleChain(o)) return; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const { min, max } = g.boundingBox;
        for (let i = 0; i < 8; i++) pts.push(new THREE.Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(o.matrixWorld)); });
      if (!pts.length) return [p, t];
      fitCam.copy(camera); fitCam.up.set(0, 1, 0); fitCam.updateProjectionMatrix();
      const ndc = (P, T) => { fitCam.position.copy(P); fitCam.lookAt(T); fitCam.updateMatrixWorld(true); const b = [Infinity, -Infinity, Infinity, -Infinity];
        for (const q of pts) { c.copy(q).project(fitCam); b[0] = Math.min(b[0], c.x); b[1] = Math.max(b[1], c.x); b[2] = Math.min(b[2], c.y); b[3] = Math.max(b[3], c.y); } return b; };
      const fits = (b) => b[0] >= -FIT && b[1] <= FIT && b[2] >= bot && b[3] <= FIT;
      if (fits(ndc(p, t))) return [p, t];
      const dir = p.clone().sub(t), P = new THREE.Vector3(), T = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), tan = Math.tan((camera.fov * Math.PI) / 360);
      for (let k = 1; k < 3; k *= 1.04) { P.copy(t).addScaledVector(dir, k); T.copy(t); let b = ndc(P, T);
        for (let j = 0; j < 3; j++) { const d = P.distanceTo(T), dx = ((b[0] + b[1]) / 2) * d * tan * camera.aspect, dy = ((b[2] + b[3]) / 2 - (FIT + bot) / 2) * d * tan;
          right.setFromMatrixColumn(fitCam.matrixWorld, 0); up.setFromMatrixColumn(fitCam.matrixWorld, 1); const m = right.multiplyScalar(dx).addScaledVector(up, dy); P.add(m); T.add(m); b = ndc(P, T); }
        if (fits(b)) break; }
      return [P, T]; }
    function view(v) { const [p, t] = VIEWS[v].map((a) => new THREE.Vector3(...a)); const inside = v === "inside"; controls.minDistance = inside ? 0.05 : 2.2; controls.maxPolarAngle = inside ? Math.PI : Math.PI * 0.58;
      mode.inside = inside; show(); menu("view", v);
      const [P, T] = inside ? [p, t] : fitView(p, t); controls.maxDistance = inside ? 1.2 : Math.max(24, P.distanceTo(T) + 1);
      flyTo(P, T); }

    // ---- modes
    // the skin turns to glass in the inside view and under a system. An inside part stands behind others from nearly every side (the oil pump behind the
    // crankcase, the units behind the baggage wall): while one is chosen, or lit by a tour step or a lesson link, in the inside view, everything else fades
    // round it (veiled). The parts asked for wear private copies of their materials (relight), which keep them solid. Not in the cutaway, the lab, a system or a part shown alone
    const around = () => mode.xray && !mode.cut && !mode.lab && !mode.iso && !mode.system && (!!selected?.userData.internal || [...linked].some((g) => g.userData.internal));
    const solid = (o) => { for (let g = partOf(o); g; g = partOf(g.parent)) if (g === selected || linked.has(g)) return true; return false; };
    const VEIL = new THREE.Color().setRGB(0.2, 0.25, 0.31);
    function ghost(k = 0.12) { veiled = around(); const see = mode.xray || !!mode.system;
      for (const m of WORN) { const o = own(m), on = veiled || (see && SHELL.includes(m)); m.transparent = on ? true : o.transparent; m.opacity = on ? Math.min(o.opacity, k) : o.opacity; m.depthWrite = on ? false : o.depthWrite;
        const veil = on && envNow === "light" && m.color; if (veil && !o.color) { o.color = m.color.clone(); m.color.copy(VEIL); } else if (!veil && o.color) { m.color.copy(o.color); o.color = null; }   // on the pale backdrop a faded white shape would vanish: it fades to grey
        if (veil) m.opacity = Math.min(o.opacity, 0.14); m.needsUpdate = true; } relight(true); }
    // what shows is decided here, in one place, from everything that is on (the inside view, the cutaway, a system, a part shown alone, the engine lab,
    // the view from the cabin, the part chosen), so that no mode undoes another one's work
    const CABIN_IN = new Set(["seats_rails", "control_wheel", "rudder_pedals", "safety_belts", "flap_switch_indicator", "trim_wheel_indicator", "master_avionics_switches", "ignition_switch", "cabin_heat_air_controls",
      "center_pedestal", "standby_indicator", "audio_panel", "throttle_control", "mixture_control", "magnetic_compass", "sun_visor", "headliner", "overhead_vent", "dome_light", "fire_extinguisher"]);
    const under = (a, b) => { for (let x = a; x; x = x.parent) if (x === b) return true; return false; };   // a is b, or sits inside it
    const HELD = new Set(); let boxes = null;
    // what stands clear of the parts asked for, in the aircraft as it is put together: faded round them it would only be in the way, so it is not drawn
    function clear(g, gs) { if (!boxes) { if (mode.explode || tweens.size) return false; boxes = new Map(Object.values(P).map((x) => [x, ownBox(x)])); }
      const b = boxes.get(g); return !b.isEmpty() && !gs.some((x) => { const w = boxes.get(x); return w.isEmpty() || w.clone().expandByScalar(Math.max(0.3, 0.5 * w.getSize(new THREE.Vector3()).length())).intersectsBox(b); }); }
    function show() { if (veiled !== around()) ghost();
      if (fuelMat) { const off = veiled && !solid(fuelLine); fuelMat.transparent = off; fuelMat.opacity = off ? 0.12 : 1; fuelMat.depthWrite = !off; }   // it cannot wear a light, so it fades by itself
      const all = Object.values(P), iso = mode.iso ? P[mode.iso] : null, isoLab = iso && under(iso, eng);
      const inWanted = (g) => (mode.inside && CABIN_IN.has(g.userData.part_id)) || (mode.cut ? true : mode.system ? g.userData.system === mode.system : mode.xray ? true : rest(g));
      const on = new Set(all.filter((g) => !g.userData.internal || inWanted(g))); if (veiled) { const gs = [selected, ...linked].filter(Boolean); for (const g of [...on]) if (g.userData.internal && clear(g, gs)) on.delete(g); }
      if (selected) on.add(selected); for (const g of linked) on.add(g);   // the part chosen always shows, and so do the parts of a tour step or of a lesson link
      for (const g of [...on]) for (let x = partOf(g.parent); x; x = partOf(x.parent)) on.add(x);   // a group stays on for a part mounted in it (the engine holds oil, fuel and ignition parts and has no shape of its own)
      for (const g of all) g.visible = mode.lab ? under(g, eng) && (!isoLab || under(g, iso) || under(iso, g)) : iso ? under(iso, g) || (under(g, iso) && on.has(g)) : on.has(g);
      for (const g of SMALL) g.userData.on = g.visible;   // small() decides which of them are drawn
      for (const c of M.root.children) if (!c.userData.part_id) c.visible = !mode.lab && !(iso && c.isMesh);   // the gear and tail groups; the panel body (a shape of no part) is not left beside a part shown alone
      // the parts that hold the part shown alone stay on (it sits in them), but their own shapes (the wing's stall-warning inlet beside an aileron, the elevator
      // round its trim tab, the propeller blades round the spinner) are not drawn or clicked: taken off the drawn layer, so a mode that turns them on or off
      // (the turning propeller) is not undone, and put back the next time
      for (const o of HELD) o.layers.enable(0); HELD.clear();
      if (iso) for (const lone of [iso, ...TWINS.filter((x) => x[0] === iso).map((x) => x[1])]) for (let h = lone.parent; h; h = h.parent) if (h.userData.part_id) for (const c of h.children) if (!c.userData.part_id) (function hide(q) { if (q.isMesh && partOf(q) !== iso && q.layers.isEnabled(0)) { q.layers.disable(0); HELD.add(q); } for (const x of q.children) if (x !== lone) hide(x); })(c);
      // the other one of the pair it sits in (the left air outlet, when the hose behind the right one is shown alone) is no place of it
      if (iso) for (const [g, t] of TWINS) if (g !== iso && under(iso, g)) (function hide(q) { if (q.userData.twin && P[q.userData.part_id] === iso) return; if (q.isMesh && q.layers.isEnabled(0)) { q.layers.disable(0); HELD.add(q); } q.children.forEach(hide); })(t);
      req(); }
    function setMode(m, on) {
      if (m === "xray") { mode.xray = on; ghost(); show(); }
      if (m === "cut") { mode.cut = on; cutR.hidden = !on; for (const mm of CUT) { mm.clippingPlanes = on ? [cutPlane] : null; if (SHELL.includes(mm)) mm.side = on ? THREE.DoubleSide : THREE.FrontSide; mm.needsUpdate = true; } relight(true); show(); }
      if (m === "explode") explode(on);
      host.querySelector(`[data-a="${m}"]`)?.setAttribute("aria-pressed", String(!!on)); req();
    }
    function system(s) { mode.system = s; menu("system", s); linked.clear(); /* as before: choosing a system (or reset) ends the lights of a lesson link */ ghost(); show();
      if (s) fit(Object.values(P).filter((g) => g.userData.system === s), 1.4); anim.fuel = s === "fuel"; req(); }
    // in the engine lab the engine keeps the lab's place; its place in the aircraft (apart or not) is where the lab puts it back when it closes. Once the lab
    // has been open during the movement, the engine is left out of it to the end (closing the lab has already put it where the movement ends)
    function explode(on) { mode.explode = on; shaded(); const from = Object.values(P).map((g) => [g, g.position.clone()]); let held = mode.lab;
      tween(700, (k) => { held ||= mode.lab; for (const [g, p0] of from) { if (g === eng && held) continue; const t = g.userData.base.clone().addScaledVector(g.userData.ex, on ? 1 : 0); g.position.lerpVectors(p0, t, k); } }, () => { contactShadow(); if (selected) label(selected); const f = framed; framed = null; f?.(); }); }   // the chosen part's label goes with it
    // the engine in the lab is lifted from the lab's place, not from its place in the aircraft; if the lab opens or closes while it moves, the lab has put it in place
    function lift(id) { const g = P[id], e = g.userData.ex.clone(), lab0 = mode.lab; if (e.lengthSq() < 1e-4) e.set(0, 0.4, 0); const b = g === eng && lab0 ? LAB_AT : g.userData.base, p0 = g.position.clone(), out = g.position.distanceTo(b) < 0.01, to = out ? b.clone().addScaledVector(e, 1.4) : b;   // worked out once: the tween calls back on every frame
      tween(500, (k) => { if (g === eng && mode.lab !== lab0) return; g.position.lerpVectors(p0, to, k); }, () => { if (selected && under(selected, g)) label(selected); }); }
    function isolate(id) { mode.iso = id; shaded(); show(); if (selected) relight(true); const cid = selected?.userData.part_id || id; if (cid) showCard(cid); }
    // parts asked for (from the list, a tour step, a lesson link, a click) must be drawn. Inside the part shown alone, it stays as it is. The part that
    // holds it (the wing round an aileron, the engine round an oil filter: their shape is in their parts) becomes the part shown alone, whole. Anything
    // else ends the showing alone. The engine lab is the engine shown alone: a part outside the engine closes it
    function room(gs) { const lone = mode.iso && P[mode.iso], up = lone ? gs.filter((g) => !under(g, lone)) : [];
      if (up.length) { const top = up.find((g) => up.every((h) => under(h, g))); mode.iso = top && under(lone, top) ? top.userData.part_id : null; shaded(); }
      if (mode.lab && gs.some((g) => !under(g, eng))) lab(false); }
    cutR.addEventListener("input", () => { cutPlane.constant = -cutAt(); req(); });

    // ---- animations: propeller, control surfaces, airflow, fuel flow
    const surf = (name) => { const out = []; M.root.traverse((o) => { if (o.name === name) out.push(o); }); return out; };
    const AIL = [...surf("aileron_r"), ...surf("aileron_l")], FLP = [...surf("wing_flaps_r"), ...surf("wing_flaps_l")], ELV = P.elevator, RUD = P.rudder;
    const level0 = () => { AIL.concat(FLP).forEach((x) => (x.rotation.z = 0)); ELV.rotation.z = 0; RUD.rotation.y = 0; };   // the control surfaces back to neutral, when «play» stops by its button or by reset
    const flowPts = new THREE.BufferGeometry(), FN = 260, fp = new Float32Array(FN * 3); for (let i = 0; i < FN; i++) { fp[i * 3] = 4 - Math.random() * 11; fp[i * 3 + 1] = 0.4 + Math.random() * 2.4; fp[i * 3 + 2] = (Math.random() - 0.5) * 12; }
    flowPts.setAttribute("position", new THREE.BufferAttribute(fp, 3)); const flow = new THREE.Points(flowPts, new THREE.PointsMaterial({ color: 0x6fe3f5, size: 0.05, transparent: true, opacity: 0.85, depthWrite: false })); flow.visible = false; scene.add(flow); notAircraft.push(flow);
    if (fuelLine) { const c = document.createElement("canvas"); c.width = 64; c.height = 4; const x = c.getContext("2d"); x.fillStyle = "#5a3d06"; x.fillRect(0, 0, 64, 4); x.fillStyle = "#ffd27a"; x.fillRect(0, 0, 22, 4);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(14, 1); fuelMat = new THREE.MeshBasicMaterial({ map: t }); fuelMat.name = fuelLine.material.name; fuelLine.material = fuelMat; }
    // the turning propeller: at speed the two blades are a faint disc (drawn once on a canvas: denser toward the hub, the painted tips a ring)
    const blades = ["propeller_blades", "propeller_tips"].map((n) => M.groups.prop.getObjectByName(n)); let disc = null;
    if (!RM) { const N = 256, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), im = x.createImageData(N, N), tipC = mats.tip.color.clone().convertLinearToSRGB();
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i + 0.5) / N * 2 - 1, v = (j + 0.5) / N * 2 - 1, r = Math.hypot(u, v), o = (j * N + i) * 4, tip = r > 0.95;
        const a = r > 1 || r < 0.1 ? 0 : (tip ? 0.2 : 0.26 - 0.19 * r) * (0.8 + 0.2 * Math.cos(2 * Math.atan2(v, u))) * Math.min(1, (1 - r) / 0.02);
        im.data[o] = tip ? tipC.r * 255 : 150; im.data[o + 1] = tip ? tipC.g * 255 : 156; im.data[o + 2] = tip ? tipC.b * 255 : 164; im.data[o + 3] = a * 255; }
      x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; blades[1].geometry.computeBoundingSphere();
      disc = new THREE.Mesh(new THREE.CircleGeometry(blades[1].geometry.boundingSphere.radius, 48).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide })); disc.name = "propeller_disc"; disc.userData.fx = true; disc.visible = false; M.groups.prop.add(disc); }
    const spin = (on) => { anim.prop = on; if (!on) M.groups.prop.rotation.x = 0;   // stopped, it stands as the model has it: the shadow on the ground was made with it so
      if (disc) { disc.visible = on; blades.forEach((m) => (m.visible = !on)); } req(); };
    let T = 0;

    // ---- engine lab: the engine alone, scaled, internals moving in step
    const engHome = { s: eng.scale.clone() }, LAB_AT = new THREE.Vector3(0, 1.2, 0);   // where the engine stands in the lab
    function lab(on) { mode.lab = on; anim.lab = on; host.querySelector('[data-a="lab"]').setAttribute("aria-pressed", String(on));
      if (on) eng.traverse((o) => (o.visible = true)); show(); ground();
      for (const id of ["crankcase", "cylinder_assembly", "rocker_box_cover", "intercylinder_baffle", "oil_sump_screen", "accessory_housing", "cylinder_barrel", "cylinder_head"]) P[id].traverse((o) => { if (!o.isMesh || (o.userData.part && o.userData.part !== id)) return;   // see-through casing in the lab; what is inside it stays solid
        if (on) { const cur = base(o), gh = cur.clone(); o.userData.solid = cur; gh.transparent = true; gh.opacity = 0.22; gh.depthWrite = false; setBase(o, gh); }   // under a highlight, the swap goes under it
        else if (o.userData.solid) { const gh = base(o); setBase(o, o.userData.solid); o.userData.solid = null; gh.dispose(); } });
      relight(true);
      // the engine moves: its matrices are made again at once, so a label, a camera fit or a click in the same moment finds it where it is drawn
      if (on) { eng.position.copy(LAB_AT); eng.scale.setScalar(3.2); eng.updateMatrixWorld(true); flyTo(new THREE.Vector3(3.2, 2.6, -3.6), LAB_AT.clone()); controls.minDistance = 1.2; }
      else { eng.position.copy(eng.userData.base).addScaledVector(eng.userData.ex, mode.explode ? 1 : 0); eng.scale.copy(engHome.s); for (const [m, p, r] of labRest) { if (p) m.position.copy(p); m.rotation.copy(r); } eng.updateMatrixWorld(true); controls.minDistance = 2.2; view("general"); if (shadowStale) contactShadow(); }
      // the part chosen follows: an engine part's label moves with the engine; a part outside the engine is hidden by the lab, so its card and label go
      if (selected) { if (on && !under(selected, eng)) select(null); else label(selected); }
      req(); }
    const pistons = P.piston_rings, rods = P.connecting_rod, crank = P.crankshaft, cam = P.camshaft;
    // where the engine's moving parts stand as built: they go back there when the lab closes, so the aircraft after the lab does not depend on the moment it was left
    const labRest = [crank, cam].map((m) => [m, null, m.rotation.clone()]).concat([...pistons.children, ...rods.children].map((m) => [m, m.position.clone(), m.rotation.clone()]));

    // «تلقائي» only: the pixel ratio follows the device. It is judged on pictures drawn on consecutive ticks (while turning or animating), in stretches of 40 pictures
    // or 2 seconds: two slow stretches in a row (under 26 pictures a second, so a browser that shows 30 a second by rule is not called slow) step it down, a bigger
    // step under 16, and that step becomes the ceiling; a quick stretch (over 52) steps it up, never above the ceiling. When one run of slow stretches has taken it
    // to the lowest ratio and the pictures are still as slow as when the run began, the pixels were not what is slow (the processor is): the ratio the run began
    // with comes back and the judging stops
    const PRMIN = Math.min(1, pr); let prTop = Math.min(DPR, PRCAP), pT = 0, pSum = 0, pN = 0, slow = 0, pr0 = 0, ms0 = 0, paced = QUAL !== "auto" || prTop <= PRMIN; const born = performance.now();
    function pace(now) { if (paced || now - born < 2500 || shade.ao?.pending) { pT = 0; return; }
      if (pT && now - pT < 1000) { pSum += now - pT; pN++; } else pSum = pN = 0; pT = now; if (pN < 40 && (pSum < 2000 || pN < 6)) return; const ms = pSum / pN; pSum = pN = 0; let next = pr;
      if (ms > 38) { if (++slow >= 2) { slow = 0;
          if (pr > PRMIN) { if (!pr0) { pr0 = pr; ms0 = ms; } next = Math.max(PRMIN, pr - (ms > 62 ? 0.5 : 0.25)); prTop = next; }
          else if (pr0) { if (ms > ms0 * 0.85) next = prTop = pr0; paced = true; } } }
      else { slow = 0; pr0 = 0; if (ms < 19 && pr < prTop) next = Math.min(prTop, pr + 0.25); else if (prTop <= PRMIN) paced = true; }
      setPx(next); }
    let prAir = 0, prLook = 0;   // while the part alone is drawn: the aircraft's ratio, kept for it, and the part's own
    function setPx(v) { if (v === pr) return; pr = v; renderer.setPixelRatio(pr); composer?.setPixelRatio(pr); size(); }
    function lookPace(now) { if (QUAL !== "auto" || pr <= PRMIN) return; if (pT && now - pT < 1000) { pSum += now - pT; pN++; } else pSum = pN = 0; pT = now; if (pN < 40 && (pSum < 2000 || pN < 6)) return;
      const ms = pSum / pN; pSum = pN = 0; if (ms <= 38) slow = 0; else if (++slow >= 2) { slow = 0; setPx(Math.max(PRMIN, pr - 0.25)); } }

    function frame(now) {
      raf = 0; inFrame = true; let baking = false;
      try { baking = draw(now); } finally { inFrame = false; }   // a fault in one picture never leaves the loop shut
      if (gone) return; if (idle < 30 || baking) raf = requestAnimationFrame(frame); else lastT = 0;   // asleep until req()
    }
    function draw(now) {
      const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0; lastT = now; T += dt; let moving = false;
      for (const tw of [...tweens]) { const k = Math.min(1, (performance.now() - tw.t0) / tw.ms); tw.f(ease(k)); if (k >= 1) { tweens.delete(tw); tw.done?.(); } moving = true; }
      lookTick(); if (lookOn) {   // the part alone: it turns once round by itself, slowly, until it is touched. The aircraft's own movements wait
        const go = lookFree > 0 && dt > 0; if (go) { look.spin(dt * 0.27); lookFree -= dt * 0.27; } if (need || go || (lookFree > 0 && !dt)) { lookPace(now); look.render(stage.clientWidth, stage.clientHeight, lookPad()); need = false; drawn = true; idle = 0; } else { idle++; pT = 0; }
        if (hook && drawn) { window.__v3d = hook; hook = null; } return false; }
      if (anim.prop) { M.groups.prop.rotation.x += dt * (RM ? 3 : 32); moving = true; }
      if (anim.surfaces) { const s = Math.sin(T * 1.6), f = (Math.sin(T * 0.7) + 1) / 2; AIL.forEach((a) => (a.rotation.z = TRAVEL.aileron * s * a.userData.side)); ELV.rotation.z = TRAVEL.elevator * Math.sin(T * 1.2); RUD.rotation.y = TRAVEL.rudder * Math.sin(T * 0.9); FLP.forEach((x) => (x.rotation.z = TRAVEL.flaps * f)); moving = true; }
      if (anim.flow) { for (let i = 0; i < FN; i++) { fp[i * 3] -= dt * 6; if (fp[i * 3] < -7) fp[i * 3] = 4; } flowPts.attributes.position.needsUpdate = true; moving = true; }
      if (anim.fuel && fuelMat) { fuelMat.map.offset.x -= dt * 0.8; moving = true; }
      if (anim.lab) { const a = T * (RM ? 0.6 : 3), PH = [0, Math.PI, Math.PI, 0]; crank.rotation.x = a; cam.rotation.x = (CORE.SPIN * a) / 2;   // the camshaft at half the crank's speed, the other way round (its gear is on the crank's gear); the valve gear and the idlers follow the two by themselves (parts/engine.js)
        pistons.children.forEach((m, i) => (m.position.z = CYL[i][1] * 0.035 * Math.cos(a + PH[i]))); rods.children.forEach((m, i) => { m.position.z = CYL[i][1] * 0.0175 * Math.cos(a + PH[i]); m.rotation.y = 0.18 * Math.sin(a + PH[i]); }); moving = true; }
      controls.update();   // damping and the opening turn go on here; a change fires «change», which asks for a picture
      const baking = !!shade.ao?.pending && !mode.lab && now > aoFrom; if (baking) { shade.ao.step(); if (!shade.ao.pending) need = true; }   // two directions of the occlusion bake a frame; the sheet changes only at the end
      if (need || moving) { pace(now);   // before the picture: a change of pixel ratio empties the canvas, and the picture drawn after it in the same frame is what the screen shows
        small(); if (composer) composer.render(); else renderer.render(scene, camera); labels.render(scene, camera); unclutter(); need = false; drawn = true; idle = 0; } else { idle++; pT = 0; }
      if (hook && drawn) { window.__v3d = hook; hook = null; }
      return baking;
    }
    ready = true; wake();   // the one place the loop starts: a size change or a touch of the controls before this only asks for a picture

    // ---- tours
    function tour(id) { const t = TOURS.find((x) => x.id === id); mode.tour = t ? { t, i: 0 } : null; tourBox.hidden = !t; menu("tour", t ? t.id : ""); if (!t) { if (mode.lab) lab(false); system(""); setMode("xray", false); select(null); return; } step(0); }
    function step(i) { const { t } = mode.tour; mode.tour.i = i; const s = t.steps[i];
      if (s.mode === "lab" && !mode.lab) lab(true); if (s.mode !== "lab" && mode.lab) lab(false);
      if (s.mode.startsWith("system:")) system(s.mode.slice(7)); else if (s.mode === "normal") { system(""); setMode("xray", false); }
      if (selected) select(null);   // only the parts of the step are lit: a part chosen before the tour gives up its light and its card
      const sp = s.parts.map((p) => P[p]).filter(Boolean); room(sp); if (s.mode === "normal" && sp.some((g) => g.userData.internal && !visibleChain(g))) setMode("xray", true);
      linked.clear(); sp.forEach((g) => linked.add(g)); show(); relight();
      label(P[s.parts[0]]); anim.fuel = !!t.flow;
      tourBox.innerHTML = `<p class="muted">${t.title} · ${i + 1}/${t.steps.length}</p><p>${s.text}</p><div class="toolbar"><button class="btn ghost" data-t="prev" ${i ? "" : "disabled"}><span class="dir-icon" aria-hidden="true">←</span> السابق</button><button class="btn" data-t="next">${i < t.steps.length - 1 ? 'التالي <span class="dir-icon" aria-hidden="true">→</span>' : "إنهاء"}</button>${LINK.lesson(t.lesson) ? `<a class="btn ghost" href="${escH(LINK.lesson(t.lesson))}">الدرس <bdi>${t.lesson}</bdi></a>` : ""}<button class="btn ghost" data-t="x">خروج</button></div>`;
      tourBox.querySelector('[data-t="prev"]').onclick = () => step(i - 1); tourBox.querySelector('[data-t="next"]').onclick = () => (i < t.steps.length - 1 ? step(i + 1) : tour("")); tourBox.querySelector('[data-t="x"]').onclick = () => { host.querySelector('[data-s="tour"]').value = ""; tour(""); }; fit(sp, 1.3); req(); }

    // ---- toolbar and menus
    const more = host.querySelector(".vmore"), shut = () => { more.hidden = true; host.querySelector('[data-a="more"]').setAttribute("aria-expanded", "false"); };   // the panel lies where the tour box (and on a phone the part card) opens
    host.querySelector(".vbar").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const a = b.dataset.a, on = b.getAttribute("aria-pressed") !== "true"; if (!/^(reset|more|full)$/.test(a)) { lookOff = true; req(); }
      if (a === "reset") { if (mode.tour) tour(""); if (mode.lab) lab(false); select(null);
        if (mode.explode || Object.values(P).some((g) => g.position.distanceToSquared(g.userData.base) > 1e-6)) setMode("explode", false);   // a part taken out with «فكّ القطعة» goes home too
        if (mode.cut) setMode("cut", false); system(""); setMode("xray", false); isolate(null); spin(false); anim.surfaces = anim.flow = false; level0(); flow.visible = false; ["play", "flow"].forEach((k) => host.querySelector(`[data-a="${k}"]`).setAttribute("aria-pressed", "false")); view("general"); }
      else if (a === "explode" || a === "xray" || a === "cut") setMode(a, on);
      else if (a === "play") { spin(on); anim.surfaces = on; b.setAttribute("aria-pressed", String(on)); if (!on) level0(); req(); }
      else if (a === "flow") { anim.flow = on; flow.visible = on; b.setAttribute("aria-pressed", String(on)); req(); }
      else if (a === "lab") lab(on);
      else if (a === "more") { more.hidden = !more.hidden; b.setAttribute("aria-expanded", String(!more.hidden)); }
      else if (a === "full") { if (document.fullscreenElement) document.exitFullscreen(); else if (wrap.requestFullscreen) wrap.requestFullscreen().catch(() => wrap.classList.toggle("vfull")); else wrap.classList.toggle("vfull"); setTimeout(size, 200); } });
    more.addEventListener("change", (e) => { const s = e.target.dataset.s, v = e.target.value; if (/^(view|system|env)$/.test(s)) { lookOff = true; req(); }
      if (s === "view") view(v); else if (s === "system") system(v); else if (s === "env") { setEnv(v); ghost(); } else if (s === "paint") { for (const m of [mats.paint, mats.plastic]) (own(m).color || m.color).set(PAINTS[v][1]); relight(true); }
      else if (s === "tour") { if (v) shut(); tour(v); } else if (s === "pick") { if (v) { if (stage.clientWidth < 720) shut(); select(v); } } else if (s === "q") { try { localStorage.setItem("birjis-v3d-q", v); } catch {} location.hash = "viewer"; location.reload(); } });
    canvas.addEventListener("keydown", (e) => { const k = e.key, r = 0.08; const off = camera.position.clone().sub(controls.target), sph = new THREE.Spherical().setFromVector3(off);
      if (lookOn && k !== "Escape") { const t = { ArrowLeft: [9, 0], ArrowRight: [-9, 0], ArrowUp: [0, 9], ArrowDown: [0, -9] }[k], z = { "+": 0.9, "=": 0.9, "-": 1.1 }[k]; if (!t && !z) return; e.preventDefault(); lookFree = 0; if (t) look.turn(...t); else look.by(z); req(); return; }
      if (k === "ArrowLeft") sph.theta -= r; else if (k === "ArrowRight") sph.theta += r; else if (k === "ArrowUp") sph.phi = Math.max(0.15, sph.phi - r); else if (k === "ArrowDown") sph.phi = Math.min(controls.maxPolarAngle, sph.phi + r);
      else if (k === "+" || k === "=") sph.radius = Math.max(controls.minDistance, sph.radius * 0.9); else if (k === "-") sph.radius = Math.min(controls.maxDistance, sph.radius * 1.1); else if (k === "Escape") { select(null); return; } else return;
      e.preventDefault(); camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph)); controls.update(); req(); });
    document.addEventListener("fullscreenchange", () => setTimeout(size, 100));

    // deep links from lessons: /c172/?parts=a,b&mode=xray|explode|cutaway|system (or #parts=…; a new hash on the same page shows its parts too)
    function deep() { const want = (param("parts") || "").split(",").filter((p) => P[p]), md = param("mode"); framed = null; room(want.map((p) => P[p]));
      // a link to several parts opens the inside view when ANY of them is an inside part (not only the first: the seats and the control
      // wheels show at rest, so a link that starts with them used to leave the engine parts after them lit but unseen)
      if (md === "xray" || md === "system" || (md !== "cutaway" && want.some((p) => P[p].userData.internal))) setMode("xray", true); if (md === "explode") setMode("explode", true); if (md === "cutaway") setMode("cut", true);
      if (want.length) { want.forEach((p) => linked.add(P[p])); select(want[0], { focus: false }); lookOff = want.length > 1 || !!md; const go = () => fit(want.map((p) => P[p])); if (md === "explode" && tweens.size) framed = go; else setTimeout(go, 50); land(); } return want; }
    // the stage lands 8 px below the sticky header (.top on the site, .rv-top in the review copy, whose note can wrap to two lines), not under it.
    // The Arabic font may still be loading here (font-display:swap): when it swaps in, the header and the text above the stage change height.
    // So once the fonts are in, measure again and, if the stage is not at header+8, land once more (not if the reader has scrolled or tapped
    // meanwhile). Both landings are then without animation; the smooth scroll (html{scroll-behavior:smooth}) is kept for when no font is pending.
    function land() { const at = () => { const hdr = document.querySelector(".top, .rv-top"), hs = hdr && getComputedStyle(hdr);
        const m = hs && /sticky|fixed/.test(hs.position) ? Math.ceil((parseFloat(hs.top) || 0) + hdr.getBoundingClientRect().height) + 8 : 0; host.style.scrollMarginTop = m + "px"; return m; };
      const jump = () => { try { host.scrollIntoView({ block: "start", behavior: "instant" }); } catch { const s = document.documentElement.style; s.scrollBehavior = "auto"; host.scrollIntoView({ block: "start" }); s.scrollBehavior = ""; } };
      at(); const F = document.fonts; if (!F || !F.ready || F.status !== "loading") { host.scrollIntoView({ block: "start" }); return; }   // no font pending (or an old browser without document.fonts): nothing will move
      // a font is still on its way: land at once. A smooth scroll that has not started when the fonts arrive (the first picture keeps the page busy)
      // would run on to its old target after the correction below, and leave the stage under the header
      jump(); let user = false; const stop = () => (user = true), EV = ["wheel", "touchstart", "keydown"]; EV.forEach((e) => addEventListener(e, stop, { passive: true }));
      F.ready.then(() => requestAnimationFrame(() => { EV.forEach((e) => removeEventListener(e, stop, { passive: true })); if (user || Math.abs(host.getBoundingClientRect().top - at()) <= 1) return; jump(); })); }
    const want = deep();
    addEventListener("hashchange", () => { if (!param("parts")) return; linked.clear(); select(null); deep(); });
    if (!RM && !want.length) { controls.autoRotate = true; controls.autoRotateSpeed = 0.6; canvas.addEventListener("pointerdown", () => (controls.autoRotate = false), { once: true }); setTimeout(() => (controls.autoRotate = false), 9000); }

    // leaving the page (not when the browser keeps it for «back»): every shape, material, texture and render target is given back, then the context
    function dispose() { if (gone) return; gone = true; cancelAnimationFrame(raf); raf = 0; ro.disconnect(); controls.dispose(); glow.forEach((m, o) => { o.material.dispose(); o.material = m; }); glow.clear();
      const seen = new Set(); scene.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material || [], o.userData.solid || [])) { if (seen.has(m)) continue; seen.add(m); for (const v of Object.values(m)) if (v && v.isTexture) v.dispose(); m.dispose(); } });
      Object.values(mats).forEach((m) => m.dispose()); Object.values(envRT).forEach((t) => t.dispose()); pm?.dispose(); Object.values(BG).forEach((t) => t.dispose()); detail.dispose(); shade.dispose();
      look?.dispose(); if (composer) { composer.passes.forEach((x) => x.dispose?.()); composer.dispose(); } renderer.dispose(); }
    addEventListener("pagehide", (e) => { if (!e.persisted) { dispose(); renderer.forceContextLoss(); } });
    // the browser took the graphics context away and gave it back (a phone tab left in the background, a driver restart). The loop is asleep, so nothing would
    // draw the picture again; and what was made on the graphics card and lives only there is empty: the three environments, the shadow on the ground, the baked
    // shade of the skin. They are made again (the old ones are let go, not disposed: they belong to the context that is gone). three has already set itself up
    // again when this runs (its own listener was added first)
    // while it is gone the canvas is the browser's own empty picture (white, with a broken-image face: the picture boards): it is hidden and a line in Arabic
    // says what happened, with a button that loads the page again for a context that does not come back by itself
    const lostBox = stage.querySelector(".vlost"); lostBox.querySelector(".vretry").addEventListener("click", () => location.reload());
    canvas.addEventListener("webglcontextlost", () => { if (gone) return; stage.classList.add("vgone"); lostBox.hidden = false; });
    canvas.addEventListener("webglcontextrestored", () => { if (gone) return; stage.classList.remove("vgone"); lostBox.hidden = true; for (const k of Object.keys(envRT)) delete envRT[k]; pm = null;
      setEnv(envNow); contactShadow(); bake(400); relight(true); look?.lost(); req(); });
    addEventListener("pageshow", (e) => { if (e.persisted && !gone) req(); });   // back from the browser's page cache: one picture, in case the canvas was emptied meanwhile

    show();   // the first picture shows what «إعادة الضبط» brings back (the tank's access cover under the wing needs the tank it is mounted in)
    // test / check:3d hook: it appears once the first picture is drawn (frame()), so «the viewer is there» also means «the viewer has drawn»
    hook = { level, three: THREE.REVISION, detail, shade, stats: () => { small(); renderer.render(scene, camera); return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }; },
      nodes: () => Object.keys(P), select, box: (g) => { const was = []; g.traverse((o) => { was.push([o, o.visible]); o.visible = true; }); let x = g.parent; const up = []; while (x) { up.push([x, x.visible]); x.visible = true; x = x.parent; }
        const b = ownBox(g); [...was, ...up].forEach(([o, v]) => (o.visible = v)); const r = (v) => [v.x, v.y, v.z].map((n) => Math.round(n * 100) / 100);
        return { center: r(b.getCenter(new THREE.Vector3())), size: r(b.getSize(new THREE.Vector3())), explode: g.userData.explode, ...(g.userData.detail ? { camera: ((q) => ({ pos: r(new THREE.Vector3(...q.pos)), target: r(new THREE.Vector3(...q.target)) }))(closeUp(g)) } : {}) }; }, setMode, system, view, lab, tour, explode: (on) => setMode("explode", on), parts: P, tone, env: (e) => { setEnv(e); relight(true); }, scene, renderer, camera, controls, lights: { hemi, sun }, req, dispose, pickAt: (x, y) => { const h = pick(x, y); return h ? h.g.userData.part_id : null; } /* the part a click at this point of the page would choose */, look: () => (lookOn ? { id: lookOn, free: lookFree, pad: lookPad(), ...look.state() } : null) /* «الشكل الحقيقي»: what it draws, or null while the aircraft is shown */, state: () => ({ awake: !!raf, pixelRatio: pr, ceiling: prTop, memory: { ...renderer.info.memory } }) };
  }
}
const SYSNAME = { structure: "الهيكل", cabin: "المقصورة", tail: "الذيل", controls: "أدوات التحكم", gear: "جهاز الهبوط", engine: "المحرك", oil: "الزيت", fuel: "الوقود", induction: "السحب والعادم والتبريد", ignition: "الإشعال والتشغيل", prop: "المروحة", electrical: "الكهرباء", instruments: "الأجهزة والسلامة" };
const PAINTS = [["أبيض", "#f4f5f7"], ["كهرماني بيرجس", "#ffb23e"], ["كحلي", "#1b2433"], ["رمادي", "#9aa3ad"], ["أحمر", "#b8322c"], ["أخضر", "#2f7d57"], ["سماوي", "#5fa4ea"]];
const escH = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
if (host) boot();
