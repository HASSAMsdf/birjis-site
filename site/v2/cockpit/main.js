// /c172/cockpit/: starts the Birjis Cessna 172S cockpit (embed.js) in #cockpit. The page asks /api/auth/me whether this person holds
// section 1 (or is an admin): explore is free, the other four modes are for subscribers. ?panel=classic opens the classic panel and
// ?hl=a,b highlights hotspots (lesson links). The texts of check, sim and fail are not in this file: a subscriber's page asks
// GET /api/cockpit/1 (netlify/functions/content.mjs, section 1 or admin) for them. window.__ck is the handle (tests/v2_ui_test.js).
import FACTS from "birjis:facts";   // content/facts + facts.d as {key:{value,unit,status}}: a virtual module of tools/pages/build.mjs
import { mountCockpit } from "./embed.js";
import { me as whoAmI } from "../common.js";   // the page's one /api/auth/me request, shared with common.js (a chunk of both entries)

const root = document.getElementById("cockpit");
if (root) start();
async function start() {
  const q = new URLSearchParams(location.search);
  const me = (await whoAmI()).user || null;
  const paid = !!(me && (me.admin || me.ent?.["1"]?.live));
  window.__ck = mountCockpit(root, { paid, panel: q.get("panel") === "classic" ? "classic" : "nxi", highlight: q.get("hl") || "", facts: FACTS, loadModes });
}
// the paid mode texts: null on 401/402, a network error or a broken answer (the mode then shows «نصوص هذا الوضع لم تصل بعد» and a retry)
async function loadModes() {
  try { const r = await fetch("/api/cockpit/1", { credentials: "same-origin" }); return r.ok ? (await r.json()).modes || null : null; } catch { return null; }
}
