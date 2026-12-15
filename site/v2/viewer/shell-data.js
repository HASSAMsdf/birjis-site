// The Cessna's outside (c172-shell.bin), bundled as bytes (esbuild's binary loader): main.js imports this file on its own when the viewer starts,
// so the page's first script stays small; if it cannot load, the viewer keeps the drawn outside.
import bytes from "./c172-shell.bin";
export default bytes;
