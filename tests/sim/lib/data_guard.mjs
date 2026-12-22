// The proof that no code of the live cockpit reads a field its page no longer gets (tools/pages/flight_data.mjs, decision ق207):
//   guard(rel, json, onRead)  the parsed data file with every dropped field turned into a getter that still gives the value and calls
//                             onRead(path of the field, stack) first; everything else is the file's own object. The getter is not
//                             enumerable, so a copy ({ ...row }) or a walk over the keys goes without the field, as in the page
//   codeFrame(stack)          the line that read it when that line is in sim/ or site/v2/flight/, else null (a test or a tool read it)
// As a preload it puts the guard under a whole run of the Node suite (each data file is known by its keys when it is parsed):
//   BIRJIS_DATA_GUARD=<log file> NODE_OPTIONS="--import <this file>" node tests/sim/index.mjs
// The log gets one line for each file loaded and one for each read by the simulator's or the page's code.
import fs from "node:fs";
import { DROP } from "../../../tools/pages/flight_data.mjs";

function hide(o, keys, at, onRead) {
  for (const k of keys) {
    if (!Object.hasOwn(o, k)) continue;
    const v = o[k];
    Object.defineProperty(o, k, { enumerable: false, configurable: true, get() { onRead(`${at}.${k}`, new Error().stack || ""); return v; } });
  }
}
export function guard(rel, json, onRead) {
  const d = DROP[rel];
  if (d.rows) json[d.rows[0]].forEach((r) => hide(r, d.rows[1], `${rel} ${r.id}`, onRead));
  if (d.deep) (function walk(x, at) {
    if (!x || typeof x !== "object") return;
    for (const k of Object.keys(x)) if (Array.isArray(x) || !d.deep.test(k)) walk(x[k], `${at}.${k}`);
    if (!Array.isArray(x)) hide(x, Object.keys(x).filter((k) => d.deep.test(k)), at, onRead);
  })(json, rel);
  hide(json, d.top, rel, onRead);
  return json;
}
export function codeFrame(stack) {
  const line = String(stack).split("\n").slice(1).find((l) => !l.includes("data_guard.mjs") && !/\(?node:|<anonymous>\)?$/.test(l)) || "";
  return /\/(sim|site\/v2\/flight)\/[^/]+\.js:/.test(line) && !line.includes("/tests/") ? line.trim() : null;
}

const LOG = process.env.BIRJIS_DATA_GUARD;
if (LOG) {
  const parse = JSON.parse, put = (s) => fs.appendFileSync(LOG, s + "\n"), said = new Set();
  const isFile = { "data/c172s-training-values.json": (j) => Array.isArray(j.values) && "frame" in j, "data/cockpit-controls.json": (j) => Array.isArray(j.controls) && "cb_rows" in j, "data/avionics.json": (j) => "softkey_levels" in j };
  JSON.parse = function (...a) {
    const j = parse.apply(this, a);
    if (!j || typeof j !== "object" || Array.isArray(j)) return j;
    for (const rel of Object.keys(isFile)) if (isFile[rel](j)) {
      put(`loaded ${rel}`);
      return guard(rel, j, (at, stack) => { const f = codeFrame(stack); if (f && !said.has(at + f)) { said.add(at + f); put(`READ ${at} by ${f}`); } });
    }
    return j;
  };
}
