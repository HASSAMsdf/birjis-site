// The cockpit's own lights (docs/flight-contract.md «Breakers»): how bright each one is, from the switches, the dimmers and the
// breaker feeds of sim/systems.js (out.feed). Pure: no three.js, no DOM. cockpit3d.js turns the levels into emissive and light
// intensities; the Node tests read them directly, so a breaker that feeds a light is checked on the light, not only on out.feed.
//   panel  SW/CB PANELS dimmer (dim.panel): the switch and breaker panels' own lighting, on the PANEL LTS breaker (IM 7-55, 7-46)
//   ped    PEDESTAL dimmer (dim.pedestal): the pedestal's two hooded lights, also on PANEL LTS (inferred: the schematic names only
//          "panel lights" on that breaker and no other breaker for the pedestal; TODO-VERIFY)
//   stby   STDBY IND dimmer (dim.flood): the lights of the standby airspeed, attitude and altitude gauges and of the compass
//          (IM 7-56), on the ESS bus breaker STDBY IND LTS
//   chart  the pilot's control-wheel map light: its rheostat (dim.chart), lit only with the NAV light switch ON (IM 7-56), on the
//          NAV LTS breaker (load map_lts)
//   disp   AVIONICS dimmer (dim.displays): at or below its auto_at end the displays set their own brightness (full here)
// Without out.feed (no systems yet) each light needs only the main bus at or above minV (sys.device_min_v).
const num = (x, d = 0) => (typeof x === "number" && Number.isFinite(x) ? x : Number.isFinite(Number(x)) && x !== null && x !== "" ? Number(x) : d);
const clamp01 = (x) => Math.min(1, Math.max(0, x));

export function lightLevels(sw, out, { minV = 0, dispAuto = -Infinity } = {}) {
  const s = sw || {}, o = out || {};
  const d = (k, def = 0) => clamp01(num(s[k], def));
  const mainV = num(o.elec && o.elec.mainV);
  const busOn = mainV > 0 && mainV >= minV;
  const F = o.feed && typeof o.feed === "object" ? o.feed : null;
  const fed = (load) => (F ? !!F[load] : busOn);
  const dd = d("dim.displays", 1);
  return {
    panel: fed("panel_lts") ? d("dim.panel") : 0,
    ped: fed("panel_lts") ? d("dim.pedestal") : 0,
    stby: fed("stby_ind_lts") ? d("dim.flood") : 0,
    chart: fed("map_lts") && s["lights.nav"] === "ON" ? d("dim.chart") : 0,
    disp: dd <= dispAuto + 1e-9 ? 1 : dd,
  };
}
