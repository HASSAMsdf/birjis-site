// What the site promises before a student opens the cockpit: one cockpit, the live 3D one (docs/cockpit-unify-contract.md). The drawn
// classic panel stays reachable only as the flat fallback, so no card, page title or answer of Meyslon's may offer it as a cockpit
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { SYSTEM } from "../../netlify/functions/ask.mjs";

const read = (p) => fs.readFileSync(new URL("../../" + p, import.meta.url), "utf8"), CLASSIC = /كلاسيك|classic/i;

test("the section's summary, the assistant's description of the site and the cockpit pages' titles name one cockpit", () => {
  const c = JSON.parse(read("content/sections.json")).find((s) => s.id === 1);
  for (const k of ["summary_ar", "summary_en"]) if (c[k]) assert.doesNotMatch(c[k], CLASSIC, k);
  assert.match(c.summary_ar, /وقمرة G1000 NXi-style/);
  assert.doesNotMatch(SYSTEM, CLASSIC); assert.match(SYSTEM, /one G1000-style cockpit/);
  const titles = [...read("tools/pages/build.mjs").matchAll(/add\("\/c172\/(?:cockpit|flight)\/", page\(\{ title: "([^"]*)", desc: "([^"]*)"/g)];
  assert.equal(titles.length, 2);
  for (const [, title, desc] of titles) assert.doesNotMatch(title + " " + desc, CLASSIC);
});
