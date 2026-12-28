// node --test tests/sim/ : site/v2/flight/world_ext.js (Phase 5, W8, decision ق135): the exterior aircraft's pure numbers.
// The model's frame to the world frame (a rotation; the CG lands on pos_w; standing on the ramp of the real flight model,
// the model's wheels touch the ground), the matrix elements with the floating origin, the control surfaces against the
// mapping of sim/aero.js, the inputs from sys.out and the servos, the propeller's angle and disc, flashes that a slow frame
// never skips, the lamps and their colours, the drawn texture, the shape and the pose of the shadow on the ground, the module's purity, and the ext.* rows.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import {
  S_FROM_M, modelToWorld, poseElements, surfaceAngles, extInputs, propStep, propDisc, flashOn, lampStates, lampColours, LAMPS,
  discPixels, shadowShape, shadowPose, FUS_N, CAP_N,
} from "../../site/v2/flight/world_ext.js";
import { makeParams } from "../../sim/params.js";
import { qFromEuler, qToMat } from "../../sim/vec.js";
import { PROP_SPIN } from "../../sim/aero.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const VALUES = JSON.parse(fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8"));
const P = makeParams(VALUES);
const D2R = Math.PI / 180;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const nearV = (a, b, tol, msg) => a.forEach((v, i) => near(v, b[i], tol, `${msg}[${i}]`));
const mv = (M, v) => M.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
// model.js: the spinner tip's model x (NOSE = 0.62 + wing.root_le_x); exterior.js reads it off the model
// (propeller group x + prop.plane_x); the test checks that the formula is still the model's
const MODEL_SRC = fs.readFileSync(ROOT + "site/v2/viewer/model.js", "utf8");
const NOSE = 0.62 + P.v("wing.root_le_x");
const kinOf = (psi, theta, phi, pos = [1200, 640, -350], cg = [1.05, 0.01, -0.9]) => ({ pos_w: pos, q: qFromEuler(psi * D2R, theta * D2R, phi * D2R), cg_s: cg });
const toW = (kin, m) => { const { A, b } = modelToWorld(P, kin, NOSE); return mv(A, m).map((x, i) => x + b[i]); };

test("the model's axes in the world: level north, east, pitched, banked; always a rotation", () => {
  assert.match(MODEL_SRC, /const NOSE = 0\.62 \+ d\("wing\.root_le_x"\)/, "model.js's spinner tip formula");
  const N = modelToWorld(P, kinOf(0, 0, 0), NOSE).A;
  nearV(mv(N, [1, 0, 0]), [0, 0, -1], 1e-12, "nose north (−z)"); nearV(mv(N, [0, 1, 0]), [0, 1, 0], 1e-12, "up"); nearV(mv(N, [0, 0, 1]), [1, 0, 0], 1e-12, "right wing east");
  const E = modelToWorld(P, kinOf(90, 0, 0), NOSE).A;
  nearV(mv(E, [1, 0, 0]), [1, 0, 0], 1e-12, "heading 090: nose east"); nearV(mv(E, [0, 0, 1]), [0, 0, 1], 1e-12, "heading 090: right wing south");
  const U = modelToWorld(P, kinOf(0, 10, 0), NOSE).A;
  nearV(mv(U, [1, 0, 0]), [0, Math.sin(10 * D2R), -Math.cos(10 * D2R)], 1e-12, "10° nose up");
  const R = modelToWorld(P, kinOf(0, 0, 25), NOSE).A;
  nearV(mv(R, [0, 0, 1]), [Math.cos(25 * D2R), -Math.sin(25 * D2R), 0], 1e-12, "25° right bank: right wing down");
  for (const M of [N, E, U, R, modelToWorld(P, kinOf(237, -12, 41), NOSE).A]) {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) near(M.reduce((s, r) => s + r[i] * r[j], 0), i === j ? 1 : 0, 1e-12, "orthonormal");
    const d = M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
    near(d, 1, 1e-12, "det +1");
  }
  // S_FROM_M: model (x fwd, y up, z right) → structural FRD
  nearV(mv(S_FROM_M, [1, 2, 3]), [1, 3, -2], 0, "S_FROM_M");
  assert.throws(() => modelToWorld(P, { pos_w: [0, 0, 0] }, NOSE), /kin/);
  assert.throws(() => modelToWorld(P, kinOf(0, 0, 0), "x"), /noseX/);
});

test("the CG of the model lands on pos_w at any attitude; R_bn and q give the same pose", () => {
  for (const [psi, th, ph] of [[0, 0, 0], [270, 3, -20], [137, -8, 33]]) {
    const kin = kinOf(psi, th, ph);
    const X = P.v("cg.datum_x") - kin.cg_s[0];   // metres aft of the spinner tip
    const mCg = [NOSE - X, -kin.cg_s[2], kin.cg_s[1]];
    nearV(toW(kin, mCg), kin.pos_w, 1e-9, `CG at ${psi}/${th}/${ph}`);
  }
  const k = kinOf(51, 4, -7);
  const a = modelToWorld(P, k, NOSE);
  const qm = (q) => { const [w, x, y, z] = q; return [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]]; };
  const b = modelToWorld(P, { ...k, q: undefined, R_bn: qm(k.q) }, NOSE);
  for (let i = 0; i < 3; i++) { nearV(a.A[i], b.A[i], 1e-12, "A from R_bn"); near(a.b[i], b.b[i], 1e-9, "b from R_bn"); }
});

test("standing on the ramp (the real flight model at rest): the model's three wheels touch the ground", async () => {
  const J = (f) => JSON.parse(fs.readFileSync(ROOT + f, "utf8"));
  const imp = (f) => import(new URL("../../" + f, import.meta.url));
  const [{ createFdm }, { createGround }, { createNav }] = await Promise.all(["sim/fdm.js", "sim/ground.js", "sim/nav.js"].map(imp));
  const W = J("data/world.json"), ground = createGround(W, createNav(W)), PK = W.airports[0].parking[0];
  const fdm = createFdm(P, { ground, world: W, state: { x_m: PK.pos[0], z_m: PK.pos[1], hdg_deg: PK.hdg, onGround: true } });
  const ctl = { elevator: 0, aileron: 0, rudder: 0, brake_l: 1, brake_r: 1, park: true, flaps_deg: 0, trim: 0, steer_deg: 0 };
  for (let i = 0; i < 240; i++) fdm.step(1 / 120, { ctl, eng: { thrust_n: 0, torque_nm: 0, rpm: 0 } });
  const kin = fdm.kin(), nx = NOSE - P.v("gear.nose_x"), mx = nx - P.v("gear.wheelbase"), tz = P.v("gear.track") / 2;
  const wheels = (fdm.detail().gear || {}).wheels || [];
  for (const [id, m] of [["nose", [nx, 0, 0]], ["main_l", [mx, 0, -tz]], ["main_r", [mx, 0, tz]]]) {
    const w = toW(kin, m), h = ground.height(w[0], w[2]);
    const comp = (wheels.find((x) => x.id === id) || {}).comp_m || 0;
    // the model stands at the static pose (comp 0); the strut's compression now moves the body by comp
    near(w[1] - comp, h, 0.005, `${id}: the model's tyre bottom vs the ground (comp ${comp.toFixed(4)} m)`);
  }
});

test("poseElements: the column-major matrix of A and b with the floating origin taken off", () => {
  const kin = kinOf(123, 5, -9), { A, b } = modelToWorld(P, kin, NOSE), o = [1024, 512, -2048];
  const e = poseElements(P, kin, NOSE, o);
  assert.equal(e.length, 16);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) assert.equal(e[j * 4 + i], A[i][j]);
  nearV([e[12], e[13], e[14]], [b[0] - o[0], b[1] - o[1], b[2] - o[2]], 1e-9, "translation");
  assert.deepEqual([e[3], e[7], e[11], e[15]], [0, 0, 0, 1]);
});

test("control surfaces: the travel rows and the mapping of sim/aero.js (trailing edge down / right positive)", () => {
  const E = P.v("surf.elevator_deg"), A = P.v("surf.aileron_deg"), R = P.v("surf.rudder_deg"), T = P.v("surf.trim_tab_deg"), TE = P.v("fdm.trim_elev_deg");
  const deg = (o) => Object.fromEntries(Object.entries(surfaceAngles(P, o)).map(([k, v]) => [k, v / D2R]));
  const z = deg({});
  for (const k of ["elev", "tab", "ailL", "ailR", "rud", "flap", "steer"]) near(z[k], 0, 1e-12, "neutral " + k);
  near(deg({ elevator: 1 }).elev, -E[0], 1e-9, "yoke back: elevator TE up");
  near(deg({ elevator: -1 }).elev, E[1], 1e-9, "yoke forward: elevator TE down");
  near(deg({ trim: 1 }).elev, -TE[1], 1e-9, "nose-up trim: the elevator floats up"); near(deg({ trim: 1 }).tab, T[1], 1e-9, "nose-up trim: tab TE down");
  near(deg({ trim: -1 }).elev, TE[0], 1e-9, "nose-down trim"); near(deg({ trim: -1 }).tab, -T[0], 1e-9, "nose-down trim: tab TE up");
  near(deg({ elevator: 1, trim: 1 }).elev, -E[0], 1e-9, "never past the stop");
  near(deg({ elevator: 2 }).elev, -E[0], 1e-9, "inputs held to ±1");
  const r = deg({ aileron: 1 });
  near(r.ailR, -A[0], 1e-9, "roll right: right aileron up"); near(r.ailL, A[1], 1e-9, "roll right: left aileron down");
  const l = deg({ aileron: -1 });
  near(l.ailR, A[1], 1e-9, "roll left: right aileron down"); near(l.ailL, -A[0], 1e-9, "roll left: left aileron up");
  near(deg({ rudder: 1 }).rud, R[1], 1e-9, "right rudder: TE right"); near(deg({ rudder: -1 }).rud, -R[0], 1e-9, "left rudder");
  near(deg({ flaps_deg: 20 }).flap, 20, 1e-12, "flaps"); near(deg({ flaps_deg: 45 }).flap, Math.max(...P.v("flaps.positions")), 1e-12, "flaps held to the last position");
  near(deg({ flaps_deg: -3 }).flap, 0, 1e-12, "no flaps up past 0");
  near(deg({ steer_deg: 12 }).steer, 12, 1e-12, "steer passes through");
  // the same lines as aero.js (a guard against the two drifting apart)
  const AERO = fs.readFileSync(ROOT + "sim/aero.js", "utf8");
  for (const line of ["const trimUp = tr >= 0 ? tr * c.trim[1] : tr * c.trim[0];", "const eUp = clamp(trimUp + (el >= 0 ? el * c.elev[0] : el * c.elev[1]), -c.elev[1], c.elev[0]);",
    "const dAilR = (ai >= 0 ? -ai * c.ail[0] : -ai * c.ail[1]) * DEG, dAilL = (ai >= 0 ? ai * c.ail[1] : ai * c.ail[0]) * DEG;", "const dRud = (ru >= 0 ? ru * c.rud[1] : ru * c.rud[0]) * DEG;",
    'trim: v("fdm.trim_elev_deg"), elev: v("surf.elevator_deg"), ail: v("surf.aileron_deg"), rud: v("surf.rudder_deg"),']) assert.ok(AERO.includes(line), "aero.js still says: " + line);
});

test("extInputs: sys.out with the autopilot's servos added (as sim/loop.js), the lights, the nose wheel", () => {
  const out = { ctl: { elevator: 0.2, aileron: -0.1, rudder: 0.3, steer_deg: 4 }, trim: 0.15, flaps_deg: 10, eng: { rpm: 2300 }, pwr: { lights: { nav: true, beacon: 1, strobe: 0, land: true, taxi: false } } };
  const i = extInputs(out, { elevator: 0.05, aileron: 0.2 });
  near(i.elevator, 0.25, 1e-12, "elevator + servo"); near(i.aileron, 0.1, 1e-12, "aileron + servo");
  assert.equal(i.rudder, 0.3); assert.equal(i.trim, 0.15); assert.equal(i.flaps_deg, 10); assert.equal(i.rpm, 2300); assert.equal(i.steer_deg, 4);
  assert.deepEqual(i.lights, { nav: true, beacon: true, strobe: false, land: true, taxi: false });
  assert.equal(extInputs(out, null, { nose_deg: -7 }).steer_deg, -7, "the nose wheel's real angle wins");
  const e = extInputs({}, undefined);
  assert.deepEqual([e.elevator, e.aileron, e.rudder, e.trim, e.flaps_deg, e.rpm, e.steer_deg], [0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(e.lights, { nav: false, beacon: false, strobe: false, land: false, taxi: false });
  const LOOP = fs.readFileSync(ROOT + "sim/loop.js", "utf8");
  assert.ok(LOOP.includes("elevator: ctl.elevator + servo.elevator, aileron: ctl.aileron + servo.aileron"), "loop.js adds the servos the same way");
});

test("the propeller: angle by rpm and PROP_SPIN, wraps in 0..2π; the disc above ext.prop_disc_rpm with hysteresis", () => {
  near(propStep(0, 2400, 1 / 60), (PROP_SPIN * 2 * Math.PI * 40 / 60 + 2 * Math.PI) % (2 * Math.PI), 1e-12, "2400 rpm for a frame");
  near(propStep(1, 0, 1), 1, 1e-12, "stopped"); near(propStep(1, -500, 1), 1, 1e-12, "no negative rpm"); near(propStep(1, 600, -1), 1, 1e-12, "no negative dt");
  let a = 0; for (let i = 0; i < 600; i++) { a = propStep(a, 2700, 1 / 60); assert.ok(a >= 0 && a < 2 * Math.PI, "in 0..2π"); }
  near(a, 0, 1e-6, "2700 rpm for 10 s: whole turns");
  const on = P.v("ext.prop_disc_rpm");
  assert.equal(propDisc(P, on - 1, false), false); assert.equal(propDisc(P, on, false), true);
  assert.equal(propDisc(P, on * 0.95, true), true, "keeps the disc a little below"); assert.equal(propDisc(P, on * 0.85, true), false);
});

test("flashes: lit for flashS each period; a slow frame never skips one; none with the rate 0", () => {
  const per = 50, fl = 0.08, T = 60 / per;
  assert.equal(flashOn(0, 0.01, per, fl), true); assert.equal(flashOn(0.5, 0.51, per, fl), false); assert.equal(flashOn(T + 0.02, T + 0.03, per, fl), true);
  for (const dt of [1 / 60, 1 / 10, 0.33, 0.5, 0.9]) {
    // every flash start kT in (0, 60] falls in a frame that reports a flash
    const frames = []; for (let t = 0; t < 60; t += dt) frames.push([t, Math.min(60, t + dt), flashOn(t, Math.min(60, t + dt), per, fl)]);
    for (let k = 1; k * T <= 60 - 1e-9; k++) {
      const f = frames.find(([a, b]) => k * T > a && k * T <= b);
      assert.ok(f && f[2], `dt ${dt}: the flash at ${(k * T).toFixed(2)} s is shown`);
    }
    if (dt < fl) { const lit = frames.filter((f) => f[2]).length * dt; near(lit / 60, fl / T, 0.03, `dt ${dt}: lit fraction`); }
  }
  assert.equal(flashOn(0, 10, 0, fl), false); assert.equal(flashOn(0, 10, per, 0), false); assert.equal(flashOn(NaN, 1, per, fl), false);
  assert.equal(flashOn(0.3, 0.31, per, fl, 0.3), true, "the phase moves the flash");
});

test("lamps: the switches, flashing beacon and strobes; colours lit and dark", () => {
  const off = lampStates(P, {}, 0, 0.01);
  assert.deepEqual(off, { nav: false, land: false, taxi: false, beacon: false, strobe: false });
  const all = { nav: true, beacon: true, strobe: true, land: true, taxi: true };
  const s = lampStates(P, all, 0, 0.01);
  assert.equal(s.nav && s.land && s.taxi, true); assert.equal(s.beacon, true, "beacon flash at t 0"); assert.equal(s.strobe, true, "strobe flash at t 0");
  const s2 = lampStates(P, all, 0.6, 0.61);
  assert.equal(s2.strobe, false, "strobe dark between flashes"); assert.equal(s2.beacon, false, "beacon dark between flashes");
  const c = lampColours(off), cl = lampColours(all);
  assert.equal(c.length, LAMPS.length * 3);
  assert.deepEqual(LAMPS, ["nav_l", "nav_r", "tail", "strobe", "beacon", "land", "taxi"]);
  const at = (arr, k) => Array.from(arr.slice(LAMPS.indexOf(k) * 3, LAMPS.indexOf(k) * 3 + 3));
  assert.ok(at(cl, "nav_l")[0] > 0.9 && at(cl, "nav_l")[1] < 0.2, "left red"); assert.ok(at(cl, "nav_r")[1] > 0.9 && at(cl, "nav_r")[0] < 0.2, "right green");
  for (const k of LAMPS) assert.ok(Math.max(...at(cl, k)) > 2 * Math.max(...at(c, k)), k + " brighter lit");
});

test("the drawn texture of the turning propeller", () => {
  for (const n of [16, 64, 128]) {
    const d = discPixels(n);
    assert.equal(d.length, n * n * 4);
    assert.equal(d[3], 0, "disc: corner clear");
    const ring = ((n / 2) * n + Math.round(n * 0.75)) * 4;
    assert.ok(d[ring + 3] > 10 && d[ring + 3] < 128, "disc faint at half radius");
  }
});

// The soft dark ellipse under the model (blobPixels, blobAlpha: only from outside, only near the ground) is gone on purpose
// (phase 2 of the one cockpit, lane R5): the shadow has the aircraft's outline and lies where the sun throws it (acshadow.js),
// so these check that its shape is the measured rows and that its pose is the model's.
test("the shadow's shape: the measured rows, the counts of the shader's arrays, one closed convex fin, wheels on the ground", () => {
  const S = shadowShape(P);
  assert.equal(S.fus.length, FUS_N); assert.equal(S.caps.length, CAP_N); assert.equal(S.wing.length, 8); assert.equal(S.tail.length, 5); assert.equal(S.fin.length, 6);
  for (const L of [S.fus, S.caps, S.fin, [S.wing], [S.tail]]) for (const r of L) for (const v of r) assert.ok(Number.isFinite(v), "a number");
  for (let i = 1; i < FUS_N; i++) assert.ok(S.fus[i][0] > S.fus[i - 1][0], "stations aft in order");
  near(Math.max(...S.fus.map((f) => f[3])) * 2, P.v("fuselage.width_max"), 0.01, "the cabin's width");
  assert.ok(Math.abs(S.wing[5] - P.v("wing.span") / 2) < 0.12, "half the span"); assert.equal(S.tail[1] * 2, P.v("tail.h_span"));
  const turn = S.fin.map((a, i) => { const b = S.fin[(i + 1) % 6], c = S.fin[(i + 2) % 6]; return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); });
  assert.ok(turn.every((t) => t < 1e-9), `the fin's corners turn one way: ${turn.map((t) => t.toFixed(3))}`);
  const low = Math.min(...S.caps.flatMap((c) => [c[1] - c[6], c[4] - c[6]]));
  assert.ok(low > -0.02 && low < 0.12, `the tires reach the ground: ${low}`);
});

test("the shadow's pose is the model's (modelToWorld with its nose at 0), from R_bn or from q, with no new object", () => {
  const out = new Float64Array(12);
  for (const [psi, th, ph] of [[0, 0, 0], [270, 3, 0], [123, -11, 38], [10, 40, -170]]) {
    const q = qFromEuler(psi * D2R, th * D2R, ph * D2R), kin = { pos_w: [512.5, 310.2, -77], q, cg_s: [0.05, 0.01, -1.1] };
    const { A, b } = modelToWorld(P, kin, 0);
    for (const k of [kin, { ...kin, R_bn: qToMat(q) }]) {
      assert.equal(shadowPose(P, k, out), out);
      for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) near(out[i * 3 + j], A[i][j], 1e-9, `A[${i}][${j}]`); near(out[9 + i], b[i], 1e-9, `b[${i}]`); }
    }
  }
});

test("purity: world_ext.js imports only sim/vec.js and sim/aero.js; no three, DOM, clock or randomness", () => {
  const src = fs.readFileSync(ROOT + "site/v2/flight/world_ext.js", "utf8");
  const imports = [...src.matchAll(/^import .* from "([^"]+)";/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ["../../../sim/vec.js", "../../../sim/aero.js"]);
  for (const bad of ["Math.random", "Date.now", "performance.now", "document.", "window.", "THREE"]) assert.ok(!src.includes(bad), "no " + bad);
  // same inputs, same outputs
  assert.deepEqual(discPixels(32), discPixels(32)); assert.deepEqual(surfaceAngles(P, { elevator: 0.3, trim: -0.2 }), surfaceAngles(P, { elevator: 0.3, trim: -0.2 }));
});

test("the ext.* rows: game values, in the block of lane 2's rows after the last annun. row", () => {
  const ids = ["ext.prop_disc_rpm", "ext.strobe_flash", "ext.beacon_flash", "ext.nav_sector_deg", "ext.beam_deg"];
  const lines = fs.readFileSync(ROOT + "data/c172s-training-values.json", "utf8").split("\n");
  const idOf = (l) => { const m = l.match(/^\s*\{\s*"id":\s*"([^"]+)"/); return m ? m[1] : null; };
  let lastAnnun = -1; lines.forEach((l, i) => { if ((idOf(l) || "").startsWith("annun.")) lastAnnun = i; });
  let end = lastAnnun; while (/^(world|render|cam|audio|ext)\./.test(idOf(lines[end + 1]) || "")) end++;
  for (const id of ids) {
    const i = lines.findIndex((l) => idOf(l) === id);
    assert.ok(i > lastAnnun && i <= end, id + " in the block");
    const r = VALUES.rows ? VALUES.rows.find((x) => x.id === id) : JSON.parse(lines[i].replace(/,\s*$/, ""));
    assert.equal(r.source, "قيمة لعبة", id + " is a game value"); assert.equal(r.verified, false, id + " unverified");
    assert.ok(typeof r.condition === "string" && /[\u0600-\u06FF]/.test(r.condition), id + " has an Arabic condition");
  }
  assert.ok(P.v("ext.prop_disc_rpm") > 0);
  for (const id of ["ext.strobe_flash", "ext.beacon_flash"]) { const [n, s] = P.v(id); assert.ok(n > 0 && s > 0 && s < 60 / n, id + ": a flash shorter than its period"); }
});
