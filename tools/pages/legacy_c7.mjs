// The Cessna 172 books of the app's Lessons tab (c7e engineer, c7p pilot) are section 1 and are not part of the airliner library
// (sections 2 and 3). tools/pages/legacy_extract.mjs and legacy_split.mjs skip them, so their stubs never land in
// content/legacy/lessons.json nor in build/paid/legacy.json (served by /api/legacy for sections 2 and 3). tests/security_test.mjs
// asserts it. A book is a Cessna book when its id starts "c7" or its LBOOK entry says ac:"c172".
export const isC7Book = (id, lbook) => /^c7/.test(String(id)) || !!(lbook && lbook.ac === "c172");
// every Cessna book key in a legacy file: content/legacy/lessons.json ({titles, hand:[{b}], books:[ids]}) or build/paid/legacy.json
// ({hand:{"b:i"}, books:{id}, en:{"b:i"}})
export function c7KeysIn(j) {
  if (!j || typeof j !== "object") return [];
  const keys = [...Object.keys(j.titles || {}), ...(Array.isArray(j.books) ? j.books : Object.keys(j.books || {})),
    ...(Array.isArray(j.hand) ? j.hand.map((h) => h && h.b) : Object.keys(j.hand || {}).map((k) => k.split(":")[0])), ...Object.keys(j.en || {}).map((k) => k.split(":")[0])];
  return [...new Set(keys.filter((b) => isC7Book(b)))];
}
