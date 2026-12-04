// /c172/cockpit/: starts the Birjis Cessna 172S cockpit (embed.js) in #cockpit. The page asks /api/auth/me whether this person holds
// section 1 (or is an admin): explore is free, the other four modes are for subscribers. ?panel=classic opens the classic panel and
// ?hl=a,b highlights hotspots (lesson links). window.__ck is the handle (tests/v2_ui_test.js).
import FACTS from "birjis:facts";   // content/facts + facts.d as {key:{value,unit,status}}: a virtual module of tools/pages/build.mjs
import { mountCockpit } from "./embed.js";

const root = document.getElementById("cockpit");
if (root) start();
async function start() {
  const q = new URLSearchParams(location.search);
  let me = null; try { const r = await fetch("/api/auth/me", { credentials: "same-origin" }); if (r.ok) me = (await r.json()).user; } catch {}
  const paid = !!(me && (me.admin || me.ent?.["1"]?.live));
  window.__ck = mountCockpit(root, { paid, panel: q.get("panel") === "classic" ? "classic" : "nxi", highlight: q.get("hl") || "", facts: FACTS });
}
