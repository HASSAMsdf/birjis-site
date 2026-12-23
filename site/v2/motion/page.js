// The motion blocks on a page without the app's 3D view (a lesson page of the site, the lessons copy): the 2D scenes run,
// a 3D scene keeps its steps and says that the picture is in the app. facts: {key: fact} as the lesson got them.
import { mountAll } from "./player.js";
import { SCENES } from "./scenes/index.js";
import { factText } from "../render.mjs";
export const mountMotions = (root, { lang = "ar", facts = {} } = {}) => mountAll(root, { scenes: SCENES, lang, gl: null, fact: (k) => (facts[k]?.status === "verified" ? factText(facts[k], lang === "en") : "") });
export const sceneFacts = () => [...new Set(Object.values(SCENES).flatMap((s) => s.facts || []))];
