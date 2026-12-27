// The small parts of the aircraft (docs/PARTS-3D-HOWTO.md): each file adds the parts of one place, in the order of the catalog.
import { wing } from "./wing.js"; import { fuselage } from "./fuselage.js"; import { tail } from "./tail.js"; import { gear } from "./gear.js"; import { cabin } from "./cabin.js"; import { panel } from "./panel.js"; import { controls } from "./controls.js";
import { engine } from "./engine.js"; import { powerplant } from "./powerplant.js"; import { fuel } from "./fuel.js"; import { valvetrain } from "./valvetrain.js"; import { oil } from "./oil.js"; import { servo } from "./servo.js"; import { ignition } from "./ignition.js";
import { exhaust } from "./exhaust.js"; import { electrics } from "./electrics.js"; import { structure } from "./structure.js"; import { linkage } from "./linkage.js";
import { skins } from "./skins.js"; import { lamps } from "./lamps.js"; import { hull } from "./hull.js"; import { empennage } from "./empennage.js";
import { cables } from "./cables.js"; import { wheels } from "./wheels.js"; import { propulsion } from "./propulsion.js";
import { airflow } from "./airflow.js"; import { spark } from "./spark.js"; import { wiring } from "./wiring.js"; import { seats } from "./seats.js";
export const DETAILS = [wing, fuselage, tail, gear, cabin, panel, controls, engine, powerplant, fuel, valvetrain, oil, servo, ignition, exhaust, electrics, structure, linkage, skins, lamps, hull, empennage, cables, wheels, propulsion, airflow, spark, wiring, seats];
