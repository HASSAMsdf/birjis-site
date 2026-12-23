// The motion player (tools/SPEC.md): one component for every `motion` block. mount() turns the static figure that render.mjs writes into a
// stage with a scrub slider, play / pause and restart. It works in the app (src/js/186l, bundled as C7M) and in the site's own pages.
// Nothing is drawn unless something changed: no animation frame is asked for while paused, off screen or on a hidden tab.
const T = { ar: { play: "شغّل", pause: "أوقف", next: "الخطوة التالية", again: "من البداية", slider: "اسحب لتحرّك الحركة", steps: "خطوات الحركة", step: (i, n) => `الخطوة ${i} من ${n}`, no3d: "المجسّم لا يعمل الآن على هذا الجهاز. اقرأ الخطوات بالترتيب.", nodraw: "الرسم لا يعمل الآن. اقرأ الخطوات بالترتيب.", app: "هذه الحركة على المجسّم تعمل داخل التطبيق.", wait: "المجسّم يتحضّر…", lost: "المجسّم انقطع لحظة ويرجع. الخطوات تعمل." },
  en: { play: "Play", pause: "Pause", next: "Next step", again: "Start again", slider: "Drag to move through the motion", steps: "Steps of the motion", step: (i, n) => `Step ${i} of ${n}`, no3d: "The 3D view does not work on this device now. Read the steps in order.", nodraw: "The drawing is not working now. Read the steps in order.", app: "This motion on the 3D model works inside the app.", wait: "The 3D view is getting ready…", lost: "The 3D view was interrupted and is coming back. The steps work." } };
export const MOTION_CSS = `.motion{margin:18px 0;padding:0;border:1px solid var(--line);border-radius:12px;background:var(--panel);overflow:hidden}
.motion .mo-stage{position:relative;aspect-ratio:16/10;max-height:62vh;width:100%;background:var(--bg)}
@media (max-width:560px){.motion .mo-stage{aspect-ratio:1/1}}
@supports not (aspect-ratio:1/1){.motion .mo-stage{height:min(62vh,340px)}}
.motion.flat .mo-stage{aspect-ratio:auto;height:auto}
.motion.flat .mo-stage canvas{display:none}
.motion.flat .mo-msg{position:static;text-align:start;place-items:start;padding:10px 14px}
.motion .mo-said{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.motion .mo-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y}
.motion .mo-msg{position:absolute;inset:0;margin:0;display:grid;place-items:center;text-align:center;padding:16px;color:var(--muted);font-size:15px}
.motion figcaption{padding:12px 14px 10px;font-weight:600;font-size:16px;line-height:1.5;color:var(--ink);text-align:start;margin:0}
.motion .mo-steps{margin:0;padding:8px 14px 14px;padding-inline-start:36px;font-size:16px;line-height:1.7;color:var(--ink)}
.motion.on .mo-steps{display:grid;list-style:none;padding-inline-start:14px;padding-block:6px 14px}
.motion.on .mo-steps li{grid-area:1/1;visibility:hidden;margin:0}
.motion.on .mo-steps li.on{visibility:visible}
.motion .mo-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 14px 0}
.motion .mo-bar button{min-height:44px;min-width:44px;padding:0 14px;border-radius:10px;border:1px solid var(--line);background:transparent;color:var(--ink);font:inherit;font-size:15px;display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;flex:none}
.motion .mo-bar .mo-play{background:var(--accent);border-color:var(--accent);color:var(--accent-ink,#1A1000);font-weight:600}
.motion .mo-bar svg{width:16px;height:16px;flex:none}
.motion .mo-bar button:focus-visible,.motion .mo-nums button:focus-visible,.motion input[type=range]:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.motion .mo-range{flex:1 1 84px;min-width:84px;height:44px;margin:0;padding:0;accent-color:var(--accent);cursor:pointer;touch-action:pan-y}
.motion .mo-nums{display:flex;gap:6px;padding:8px 14px 0;margin:0}
.motion .mo-nums button{flex:1 1 0;min-width:24px;min-height:36px;border:0;border-block-start:3px solid var(--line);border-radius:0;background:transparent;color:var(--muted);font:inherit;font-size:14px;cursor:pointer;padding:2px 0 0}
.motion .mo-nums button.done{border-color:color-mix(in srgb,var(--accent) 55%,var(--line))}
.motion .mo-nums button[aria-current=step]{border-color:var(--accent);color:var(--ink);font-weight:700}`;
const IC = { play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor"/></svg>', pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor"/></svg>',
  again: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3v10M13 3L6 8l7 5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>' };
export const pageColours = (el) => { const cs = getComputedStyle(el || document.documentElement), v = (k, d) => (cs.getPropertyValue("--" + k) || "").trim() || d;
  return { bg: v("bg", "#09090B"), panel: v("panel", "#111114"), ink: v("ink", "#FAFAFA"), muted: v("muted", "#A1A1AA"), line: v("line", "#27272A"), accent: v("accent", "#FFB23E"), power: v("power", v("bad", "#F0705F")), caution: v("caution", v("warn", "#E0A642")),
    fuel: v("fuel", "#5FA4EA"), hyd: v("hyd", v("ok", "#52C28A")), ctrl: v("ctrl", "#5FA4EA"), sys: v("sys", "#3CC4C6"), struct: v("struct", "#8A8F98") }; };
let playing = null;   // the one motion that runs now: starting another stops it
const live = new Set();
export function addCss(doc = document) { if (doc.getElementById("motionCss")) return; const s = doc.createElement("style"); s.id = "motionCss"; s.textContent = MOTION_CSS; doc.head.appendChild(s); }

// o: scenes {id: scene}, lang, colours() , fact(key) -> text or "", gl {ready(), paint(g, W, H, scene, p, C, env)} or null (no 3D here), auto (default true)
export function mount(fig, o) {
  const id = fig.getAttribute("data-motion"), sc = o.scenes[id], lang = o.lang === "en" ? "en" : "ar", t = T[lang]; if (!sc || fig._mo) return fig._mo || null;
  addCss(fig.ownerDocument); const doc = fig.ownerDocument, win = doc.defaultView, mq = win.matchMedia("(prefers-reduced-motion: reduce)");
  const lis = [...fig.querySelectorAll(".mo-steps li")], at = lis.map((l) => +l.getAttribute("data-at") || 0), N = lis.length,
    // where a step stands still when it is asked for: at its result, not at its first instant (the block's `show`, else just before the next step)
    rest = lis.map((l, i) => +l.getAttribute("data-show") || (i < N - 1 ? at[i + 1] - 0.006 : 1)), dur = Math.max(4, sc.dur || 12);
  const el = (h) => { const d = doc.createElement("div"); d.innerHTML = h; return d.firstElementChild; };
  const stage = el('<div class="mo-stage"><canvas></canvas><p class="mo-msg" hidden></p></div>'), cv = stage.firstChild, msg = stage.lastChild;
  const bar = el(`<div class="mo-bar"><button type="button" class="mo-play"></button><button type="button" class="mo-again" aria-label="${t.again}" title="${t.again}">${IC.again}</button><input class="mo-range" type="range" min="0" max="1000" step="1" value="0" aria-label="${t.slider}"></div>`);
  const nums = el(`<div class="mo-nums" role="group" aria-label="${t.steps}">${at.map((_, i) => `<button type="button" data-s="${i}" aria-label="${t.step(i + 1, N)}">${i + 1}</button>`).join("")}</div>`);
  const said = el('<p class="mo-said" aria-live="polite"></p>');
  const cap = fig.querySelector("figcaption"), ol = fig.querySelector(".mo-steps"); fig.insertBefore(cap, fig.firstChild); fig.insertBefore(stage, cap.nextSibling); fig.insertBefore(bar, ol); fig.insertBefore(nums, ol); fig.appendChild(said); fig.classList.add("on");
  cv.setAttribute("role", "img"); cv.setAttribute("aria-label", cap.textContent);
  const bPlay = bar.children[0], bAgain = bar.children[1], rng = bar.children[2];
  let p = 0, run = false, raf = 0, last = 0, seen = false, started = false, cur = -1, C = null, dead = false, frames = 0, drawT = 0, retry = 0, miss = false;
  let no3d = false; const is3d = !!sc.three, stepOf = (q) => { let i = 0; while (i < N - 1 && q >= at[i + 1] - 1e-6) i++; return i; };
  const env = { lang, t: (ar) => (lang === "en" ? (sc.labels && sc.labels[ar]) || ar : ar), fact: (k) => (o.fact ? o.fact(k) || "" : ""), reduced: mq.matches };
  const say = (m) => { msg.hidden = !m; msg.textContent = m || ""; cv.style.visibility = m ? "hidden" : ""; };
  // no 3D view for good (this page has none, or the device cannot): the steps stay, walked with «next step», without an empty stage
  function flat(m) { no3d = true; miss = false; fig.classList.add("flat"); say(m); }
  function draw() {
    if (dead || !cv.isConnected || no3d) return; const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(win.devicePixelRatio || 1, 2), w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (!C) C = o.colours ? o.colours() : pageColours(fig); const g = cv.getContext("2d"), t0 = win.performance.now(); env.dpr = dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
    try {
      if (is3d) { const r = o.gl.paint(g, W, H, sc, p, C, env); if (r === false) { pause(); flat(t.no3d); sync(); return; }
        if (r !== true) { miss = true; say(t[r] || t.wait); if (seen && !doc.hidden && !retry) retry = win.setTimeout(() => { retry = 0; draw(); }, 400); return; } }
      else sc.draw(g, W, H, p, C, env);
      miss = false; if (!msg.hidden) say("");
    } catch (e) { win.console.error(e); pause(); flat(is3d ? t.no3d : t.nodraw); sync(); }
    frames++; drawT += win.performance.now() - t0;
  }
  function sync() {
    const i = stepOf(p), en = mq.matches || no3d; rng.value = String(Math.round(p * 1000));
    if (i !== cur) { cur = i; lis.forEach((l, k) => l.classList.toggle("on", k === i)); [...nums.children].forEach((b, k) => { b.classList.toggle("done", k < i); if (k === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); }); }
    rng.setAttribute("aria-valuetext", `${t.step(i + 1, N)}: ${lis[i] ? lis[i].textContent : ""}`);
    const k = en ? "next" : run ? "pause" : "play"; if (bPlay.dataset.k !== k) { bPlay.dataset.k = k; bPlay.innerHTML = (k === "next" ? "" : IC[k]) + `<span>${t[k]}</span>`; }
  }
  const seek = (q) => { p = q < 0 ? 0 : q > 1 ? 1 : q; sync(); if (!run) draw(); };
  function tick(ts) {
    raf = 0; if (!run || dead) return; if (!cv.isConnected) { destroy(); return; }
    if (!seen || doc.hidden) { last = 0; run = false; if (playing === api) playing = null; api.held = true; sync(); return; }
    const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0; last = ts; if (!miss) p = Math.min(1, p + dt / dur); sync(); draw(); if (p >= 1) { pause(); return; } raf = win.requestAnimationFrame(tick);
  }
  const go = (i) => { seek(rest[i]); said.textContent = `${t.step(i + 1, N)}: ${lis[i].textContent}`; };   // a step asked for by the student is read out; the ones that pass while it plays are not
  function play() { if (dead) return; started = true; if (mq.matches || no3d) { go(cur >= N - 1 ? 0 : cur + 1); return; } if (run) return; if (playing && playing !== api) playing.pause(); playing = api; api.held = false; if (p >= 1) p = 0; run = true; last = 0; sync(); raf = win.requestAnimationFrame(tick); }
  function pause() { api.held = false; if (raf) win.cancelAnimationFrame(raf); raf = 0; run = false; if (playing === api) playing = null; sync(); }
  bPlay.addEventListener("click", () => (run ? pause() : play()));
  bAgain.addEventListener("click", () => { const was = run; pause(); seek(0); if (was) play(); });
  const hand = () => { started = true; if (run || api.held) pause(); };
  rng.addEventListener("pointerdown", hand); rng.addEventListener("input", () => { hand(); seek(+rng.value / 1000); });
  rng.addEventListener("keydown", (e) => { const rtl = win.getComputedStyle(rng).direction === "rtl", d = { ArrowUp: 1, ArrowDown: -1, ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key];
    if (d) { e.preventDefault(); hand(); seek(p + d * 0.02); } else if (e.key === "PageUp" || e.key === "PageDown") { e.preventDefault(); hand(); const i = stepOf(p) + (e.key === "PageUp" ? 1 : -1); if (i < 0) seek(0); else go(Math.min(i, N - 1)); } });
  nums.addEventListener("click", (e) => { const b = e.target.closest("[data-s]"); if (b) { hand(); go(+b.dataset.s); } });
  const io = win.IntersectionObserver ? new win.IntersectionObserver((en) => { const r = en[en.length - 1].intersectionRatio; seen = r > 0.15; if (seen && api.held) play(); else if (seen && (miss || !frames)) draw(); if (r >= 0.6 && !started && o.auto !== false && !mq.matches && !no3d) play(); }, { threshold: [0, 0.16, 0.6] }) : null;
  if (io) io.observe(stage); else seen = true;
  const ro = win.ResizeObserver ? new win.ResizeObserver(() => { if (!run) draw(); }) : null; if (ro) ro.observe(stage);
  const mo = new win.MutationObserver(() => { C = null; if (!run) draw(); }); mo.observe(doc.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
  const onMq = () => { env.reduced = mq.matches; if (mq.matches) pause(); sync(); draw(); }; if (mq.addEventListener) mq.addEventListener("change", onMq);
  const onVis = () => { if (!doc.hidden && api.held && seen) play(); }; doc.addEventListener("visibilitychange", onVis);
  function destroy() { if (dead) return; pause(); dead = true; if (retry) win.clearTimeout(retry); if (io) io.disconnect(); if (ro) ro.disconnect(); mo.disconnect(); if (mq.removeEventListener) mq.removeEventListener("change", onMq); doc.removeEventListener("visibilitychange", onVis); live.delete(api); fig._mo = null; }
  const api = { id, el: fig, held: false, play, pause, seek, draw, destroy, state: () => ({ p, run, step: stepOf(p), frames, ms: frames ? drawT / frames : 0, reduced: mq.matches }) };
  fig._mo = api; live.add(api); if (is3d && !o.gl) flat(t.app); sync(); draw(); if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(() => { if (!run) draw(); });
  return api;
}
export function mountAll(root, o) { sweep(); return [...root.querySelectorAll("figure[data-motion]")].map((f) => mount(f, o)).filter(Boolean); }
// players whose figure has left the page (a lesson was closed)
export function sweep() { for (const a of [...live]) if (!a.el.isConnected) a.destroy(); }
