// The cabin round the pilot (cockpit3d.js builds it once): floor, walls, roof, glareshield, windshield posts, door frames, seats,
// the pedestal's sides and tunnel, and the glass; and the cabin's own two lights. Sizes come from layout.js `cabin`
// (data/c172s-training-values.json); colours are UI constants.
import * as THREE from "three";
import { GB, lin } from "./geo3d.js";

// cabin and hardware colours (UI)
export const CAB = { floor: "#2a2b2e", firewall: "#1d1e21", under: "#232427", wall: "#4a4c51", wallLow: "#3d3f44", roof: "#8e9094", glare: "#151619",
  post: "#2b2c30", seat: "#3a3c41", seatBack: "#34363b", tunnel: "#3c3f44", pedSide: "#393c41", bezelSide: "#1c1e22", housing: "#121314", rim: "#1b1d21",
  hourBox: "#101113", glass: "#b9d3e6" };

// L: createLayout(); group: the cockpit's group; G, MT: cockpit3d.js's owners of geometries and materials (disposed with it);
// matPlain: the painted (vertex colour) material of the cabin and the hardware
export function buildCabin({ L, group, G, MT, matPlain }) {
  const C = L.cabin;
  const gb = new GB(), k = (h) => lin(h), hw = C.halfW, fw = C.firewallZ, top = C.top;
  const zBack = Math.max(C.seat.z + C.seat.depth + 0.25, C.doorZ[1] + 0.15), roofY = C.wsTop[1];
  const [wbz, wby] = C.wsBase, [wtz] = C.wsTop, lipY = top + 0.012, lipLow = top + 0.003;
  gb.quad([-hw, 0, fw], [hw, 0, fw], [hw, 0, zBack], [-hw, 0, zBack], k(CAB.floor));
  gb.quad([-hw, 0, fw], [hw, 0, fw], [hw, C.yB, fw], [-hw, C.yB, fw], k(CAB.firewall));
  gb.quad([-hw, C.yB, fw], [hw, C.yB, fw], [hw, C.yB, C.zB], [-hw, C.yB, C.zB], k(CAB.under));
  gb.quad([-hw, 0, zBack], [hw, 0, zBack], [hw, roofY, zBack], [-hw, roofY, zBack], k(CAB.wall));
  gb.quad([-hw, roofY, wtz], [hw, roofY, wtz], [hw, roofY, zBack], [-hw, roofY, zBack], k(CAB.roof));
  // glareshield: top from the lip to the windshield's base, the lip's face and its underside
  gb.quad([-hw, lipY, C.glareLip], [hw, lipY, C.glareLip], [hw, wby, wbz], [-hw, wby, wbz], k(CAB.glare));
  gb.quad([-hw, lipLow, C.glareLip], [hw, lipLow, C.glareLip], [hw, lipY, C.glareLip], [-hw, lipY, C.glareLip], k(CAB.glare));
  gb.quad([-hw, lipLow, 0], [hw, lipLow, 0], [hw, lipLow, C.glareLip], [-hw, lipLow, C.glareLip], k(CAB.glare));
  for (const sx of [-1, 1]) {
    const x = sx * hw, W = (z, y) => [x, y, z];
    gb.poly([W(fw, 0), W(zBack, 0), W(zBack, roofY), W(C.doorZ[1], roofY), W(C.doorZ[1], C.sillY), W(0.06, C.sillY), W(C.glareLip, lipY), W(wbz, wby), W(fw, wby)], k(CAB.wallLow));
    gb.beam([x - sx * 0.015, wby, wbz], [x - sx * 0.015, roofY, wtz], 0.03, k(CAB.post));                       // windshield post
    gb.beam([x - sx * 0.012, C.sillY, C.doorZ[0]], [x - sx * 0.012, roofY, C.doorZ[0]], 0.024, k(CAB.post));   // door frame
    gb.beam([x - sx * 0.012, C.sillY, 0.06], [x - sx * 0.012, C.sillY, C.doorZ[1]], 0.024, k(CAB.post));        // sill
    // pedestal sides and seats
    const px = sx < 0 ? C.pedX[0] : C.pedX[1], Q = (z, y) => [px, y, z];
    gb.poly([Q(0, C.yb), Q(C.zf, C.tunnelH), Q(C.pedEndZ, C.tunnelH), Q(C.pedEndZ, 0), Q(fw, 0), Q(fw, C.yb)], k(CAB.pedSide));
    const st = C.seat, cx = sx * st.x, cy = st.cushionY, ct = st.cushionT;
    gb.box([cx, cy - ct / 2, st.z + st.depth / 2], [st.w, ct, st.depth], k(CAB.seat));
    gb.box([cx, (cy - ct) / 2, st.z + st.depth / 2 + 0.03], [st.w * 0.7, cy - ct, st.depth * 0.7], k(CAB.seatBack));
    gb.box([cx, (cy + st.backY) / 2, st.z + st.depth + 0.04], [st.w, st.backY - cy, 0.09], k(CAB.seatBack));
    gb.box([cx, (st.backY + st.headY) / 2, st.z + st.depth + 0.04], [st.w * 0.55, st.headY - st.backY, 0.07], k(CAB.seat));
  }
  // the tunnel behind the pedestal's top
  const [x0, x1] = C.pedX, tH = C.tunnelH, z0 = C.pedEndZ, z1 = C.seat.z + C.seat.depth;
  gb.quad([x0, tH, z0], [x1, tH, z0], [x1, tH, z1], [x0, tH, z1], k(CAB.tunnel));
  gb.quad([x0, 0, z0], [x1, 0, z0], [x1, tH, z0], [x0, tH, z0], k(CAB.tunnel));
  for (const x of [x0, x1]) gb.quad([x, 0, z0], [x, 0, z1], [x, tH, z1], [x, tH, z0], k(CAB.tunnel));
  const m = new THREE.Mesh(G(gb.geometry()), matPlain); m.name = "cabin"; group.add(m);

  const gl = new GB({ color: false });
  gl.quad([-hw, wby, wbz], [hw, wby, wbz], [hw, roofY, wtz], [-hw, roofY, wtz]);
  for (const sx of [-1, 1]) { const x = sx * hw * 0.999, W = (z, y) => [x, y, z]; gl.poly([W(0.06, C.sillY), W(C.doorZ[1], C.sillY), W(C.doorZ[1], roofY), W(wtz, roofY), W(wbz, wby), W(C.glareLip, lipY)]); }
  const glass = new THREE.Mesh(G(gl.geometry()), MT(new THREE.MeshBasicMaterial({ color: CAB.glass, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false })));
  glass.name = "glass"; glass.renderOrder = 2; group.add(glass);
}

// the daylight inside the cabin (main.js scales both by the time of day through their names)
export function cabinLights(group) {
  const hemi = new THREE.HemisphereLight("#f4f7fb", "#4a4540", 2.4); hemi.name = "cockpit-ambient"; group.add(hemi);
  const sun = new THREE.DirectionalLight("#fff6ea", 1.4); sun.position.set(-0.6, 2.6, 1.2); sun.target.position.set(0, 0.5, 0); sun.name = "cockpit-sun"; group.add(sun, sun.target);
  return { hemi, sun };
}
