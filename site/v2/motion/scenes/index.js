// The motion scenes by id (tools/SPEC.md). A lesson's `motion` block names one; scripts/validate-content.mjs reads this list too, so a
// scene file must load in Node: no DOM at import.
import flaps_extend from "./flaps_extend.js";
import fuel_flow from "./fuel_flow.js";
import wind_triangle from "./wind_triangle.js";
import traffic_pattern from "./traffic_pattern.js";
import pfd_tour from "./pfd_tour.js";
import wheel_explode from "./wheel_explode.js";
export const SCENES = Object.fromEntries([flaps_extend, fuel_flow, wind_triangle, traffic_pattern, pfd_tour, wheel_explode].map((s) => [s.id, s]));
