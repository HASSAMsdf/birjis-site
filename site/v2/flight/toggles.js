// The pilot's small electrical switches: bat-handle switches in a ring on the photograph of the panel (172S NAV III information manual,
// Figure 7-2, item 8, and STBY BATT, item 2), not rockers. layout.js paints their holes and names, parts3d.js draws them.
const IDS = new Set(["fuel_pump", "beacon", "land", "taxi", "nav_lights", "strobe", "pitot_heat", "stby_batt"]);
export const isToggle = (c) => c.art === "toggle" || IDS.has(c.id);
