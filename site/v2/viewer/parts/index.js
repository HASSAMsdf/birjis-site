// The small parts of the aircraft (docs/PARTS-3D-HOWTO.md): each file adds the parts of one place, in the order of the catalog.
import { wing } from "./wing.js"; import { fuselage } from "./fuselage.js"; import { tail } from "./tail.js"; import { gear } from "./gear.js"; import { cabin } from "./cabin.js"; import { panel } from "./panel.js"; import { controls } from "./controls.js";
import { engine } from "./engine.js"; import { powerplant } from "./powerplant.js"; import { fuel } from "./fuel.js";
export const DETAILS = [wing, fuselage, tail, gear, cabin, panel, controls, engine, powerplant, fuel];
