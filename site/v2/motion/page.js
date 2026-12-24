// The motions of a lesson page of the site: every scene, and mountMotions(root, {lang, facts}) (mount_page.js).
import { mountWith } from "./mount_page.js";
import { SCENES } from "./scenes/index.js";
export const mountMotions = (root, o) => mountWith(SCENES, root, o);
export const sceneFacts = () => [...new Set(Object.values(SCENES).flatMap((s) => s.facts || []))];
