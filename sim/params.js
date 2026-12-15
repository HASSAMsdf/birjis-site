// The aircraft numbers for the simulation (Node + browser).
// makeParams(json) takes the parsed data/c172s-training-values.json (the caller reads the file:
// sim/ never imports JSON) and returns P:
//   P.v(id)        the value (throws on an unknown id, so a typo fails loudly)
//   P.has(id)      true when the id exists
//   P.entry(id)    the whole row { id, value, unit, condition, source, sourceUrl, verified }
//   P.ids()        every id, in file order
//   P.notice       the notice sentence for the start screen
//   P.kcasFromKias(kias, flapsDeg, altStatic = false)
//   P.kiasFromKcas(kcas, flapsDeg, altStatic = false)
//   P.tachGreen(altFt) -> [lo, hi] RPM
//
// Airspeed calibration: piecewise linear through the published tables asi.cal_flaps0/10/30
// (asi.alt_static_flaps0/10/30 with the alternate static source). Between flap settings the two
// neighbouring tables are blended linearly (0-10 and 10-30 degrees). Outside a table the
// difference KCAS - KIAS of its first or last row is held constant ("clamped" extrapolation),
// so the function is defined, continuous and increasing for every speed.
// kiasFromKcas is the exact numerical inverse of kcasFromKias (bisection), so a round trip
// returns the same speed.

const CAL_NORMAL = ["asi.cal_flaps0", "asi.cal_flaps10", "asi.cal_flaps30"];
const CAL_ALT = ["asi.alt_static_flaps0", "asi.alt_static_flaps10", "asi.alt_static_flaps30"];

function interpRows(rows, x) {
  // rows: [[x, y], ...] sorted by x. Constant offset (y - x) beyond both ends.
  const n = rows.length;
  if (x <= rows[0][0]) return x + (rows[0][1] - rows[0][0]);
  if (x >= rows[n - 1][0]) return x + (rows[n - 1][1] - rows[n - 1][0]);
  for (let i = 1; i < n; i++) {
    const [x1, y1] = rows[i];
    if (x <= x1) {
      const [x0, y0] = rows[i - 1];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return x + (rows[n - 1][1] - rows[n - 1][0]);
}

function checkTable(id, rows) {
  if (!Array.isArray(rows) || rows.length < 2) throw new Error(`params: ${id} is not a table`);
  for (let i = 1; i < rows.length; i++) {
    if (!(rows[i][0] > rows[i - 1][0]) || !(rows[i][1] > rows[i - 1][1])) {
      throw new Error(`params: ${id} must increase in both columns (row ${i})`);
    }
  }
}

export function makeParams(json) {
  if (!json || !Array.isArray(json.values)) throw new Error("params: expected { values: [...] }");
  const byId = new Map();
  for (const row of json.values) {
    if (!row || typeof row.id !== "string" || !row.id) throw new Error("params: a row without id");
    if (byId.has(row.id)) throw new Error(`params: duplicate id ${row.id}`);
    byId.set(row.id, row);
  }

  function entry(id) {
    const row = byId.get(id);
    if (!row) throw new Error(`params: unknown id "${id}"`);
    return row;
  }
  const v = (id) => entry(id).value;
  const has = (id) => byId.has(id);

  const tables = (alt) => (alt ? CAL_ALT : CAL_NORMAL).map((id) => {
    const rows = v(id);
    checkTable(id, rows);
    return rows;
  });
  let cache = null;
  const getTables = () => (cache || (cache = { normal: tables(false), alt: tables(true) }));

  function kcasFromKias(kias, flapsDeg = 0, altStatic = false) {
    const [t0, t10, t30] = altStatic ? getTables().alt : getTables().normal;
    const f = Math.min(30, Math.max(0, Number(flapsDeg) || 0));
    if (f <= 10) {
      const a = interpRows(t0, kias);
      const b = interpRows(t10, kias);
      return a + (b - a) * (f / 10);
    }
    const a = interpRows(t10, kias);
    const b = interpRows(t30, kias);
    return a + (b - a) * ((f - 10) / 20);
  }

  function kiasFromKcas(kcas, flapsDeg = 0, altStatic = false) {
    // Every table offset is a few knots, so +-100 kt brackets the answer.
    let lo = kcas - 100;
    let hi = kcas + 100;
    for (let i = 0; i < 60; i++) {
      const mid = 0.5 * (lo + hi);
      if (kcasFromKias(mid, flapsDeg, altStatic) < kcas) lo = mid; else hi = mid;
    }
    return 0.5 * (lo + hi);
  }

  function tachGreen(altFt) {
    const rows = v("engine.tach_green");
    const a = Number(altFt) || 0;
    if (a <= rows[0][0]) return [rows[0][1], rows[0][2]];
    const last = rows[rows.length - 1];
    if (a >= last[0]) return [last[1], last[2]];
    for (let i = 1; i < rows.length; i++) {
      if (a <= rows[i][0]) {
        const r0 = rows[i - 1];
        const r1 = rows[i];
        const t = (a - r0[0]) / (r1[0] - r0[0]);
        return [r0[1] + (r1[1] - r0[1]) * t, r0[2] + (r1[2] - r0[2]) * t];
      }
    }
    return [last[1], last[2]];
  }

  return {
    v,
    has,
    entry,
    ids: () => [...byId.keys()],
    notice: json.notice,
    kcasFromKias,
    kiasFromKcas,
    tachGreen,
  };
}
