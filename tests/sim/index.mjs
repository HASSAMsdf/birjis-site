// Lets `node --test tests/sim/` work on Node 22, which takes a directory argument as a module
// path (package.json "main" points here) instead of searching it: this file loads every
// *.test.mjs in this folder, so each of their tests is reported as usual.
// `node --test tests/sim/*.test.mjs` runs the same tests file by file.
import fs from "node:fs";

const dir = new URL("./", import.meta.url);
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".test.mjs")).sort()) {
  await import(new URL(f, dir));
}
