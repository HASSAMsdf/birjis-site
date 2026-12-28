// The glareshield's upper surface, for everyone who draws on it, looks over it or lays controls out against it (cabin3d.js draws
// it, nose3d.js stands the compass on it, flyframe.js finds where the view starts over it). Pure maths, no three.js.
//   glareSurface(cabin) → { y(x, t), z(x, t), n }   cabin: layout.js `cabin`; x: metres from the cockpit's middle, −halfW … halfW;
//                          t: 0 at the lip over the panel … 1 at the windshield's lower edge
export function glareSurface(c) {
  const lipY = c.top + 0.012, [bz, by] = c.wsBase;
  return { y: (x, t) => lipY + (by - lipY) * t, z: (x, t) => c.glareLip + (bz - c.glareLip) * t };
}
