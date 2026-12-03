// Which sections have something to sell in a paid bundle (build/paid/content.json): counts only, no lesson text.
// Pure, so tools/pages/paid.mjs can write build/paid/ready.json at build time and netlify/lib/ready.mjs can read it
// (checkout and /api/sections must not bundle the paid content itself; it stays inside the content function).
// Section 1 (Cessna 172) = its paid lessons (not the free first lesson of a unit) and part cards; sections 2 and 3 share the
// airliner library moved to the server by legacy_split.mjs. A draft counts only in a bundle built with drafts (a preview).
const shown = (P, d) => !!P.publish_drafts || !["draft", "needs_review"].includes(d?.status);
export function summarize(P = {}) {
  const lessons = Object.values(P.lessons || {}).filter((L) => !L.free && shown(P, L)).length;
  const parts = Object.values(P.parts || {}).filter((x) => shown(P, x)).length;
  const lib = Object.keys(P.legacy?.hand || {}).length, libSecs = P.legacy?.sections || [];
  const sections = { 1: { lessons, parts, ready: lessons + parts > 0 } };
  for (const s of [2, 3]) sections[s] = { library: libSecs.includes(s) ? lib : 0, ready: libSecs.includes(s) && lib > 0 };
  return { publish_drafts: !!P.publish_drafts, sections };
}
