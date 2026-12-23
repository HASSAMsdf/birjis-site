// The site shows the Cessna 172 alone (src/js/000-visible.js, the owner's decision 2026-12-23). The A380, 747 and 737 stay in the project,
// and their own checks go on: this gives every page of the browser the list of all four aircraft before the app starts, as the app was
// before that decision. tests/one_aircraft_test.js checks what the students see (no such list).
// usage: require('./lib/all_aircraft.cjs')(await chromium.launch(...))  -> the same browser
module.exports = (b) => { const nc = b.newContext.bind(b);
  b.newContext = async (o) => { const c = await nc(o); await c.addInitScript(() => { window.BIRJIS_VIS = ['a380', 'b747', 'b737', 'c172']; }); return c; };
  return b; };
