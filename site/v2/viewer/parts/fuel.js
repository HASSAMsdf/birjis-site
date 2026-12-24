// The small parts of the fuel system (docs/PARTS-3D-HOWTO.md): tanks, lines, reservoir, pumps, strainer, control unit, flow divider, nozzles. Each shape is written in the aircraft's own axes (metres, +X forward, +Y up,
// +Z right) at its place on the drawn aircraft; K is the kit of site/v2/viewer/model.js (addDetails). E(x, y, z) is a point given from the middle of the engine, as model.js gives them.
// A thickness, a number of teeth or a bolt circle below is a choice of the picture, not a dimension of the engine.
export function fuel(K) {
  const { EX, EY } = K, E = (x, y, z) => [EX + x, EY + y, z];
  void E;
}
