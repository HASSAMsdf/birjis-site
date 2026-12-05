// The Cessna cockpit's tap areas, measured in the page (CommonJS; pass CK_HITS to page.evaluate as a string). Used by tests/c172_app_test.js.
// For every hotspot of the panel on screen it takes points ON the hotspot's own drawing: a grid over each drawn element, kept where
// isPointInFill / isPointInStroke says the element paints it (a text: its box), inside every clip-path above it, inside the visible
// panel and not under the app's own bars. Each point is looked up with elementFromPoint (in the cockpit's shadow root when there is one):
//   own     it opens this hotspot;
//   under   another hotspot drawn LATER covers it with its own drawing (the tapes on the attitude, a knob on the PFD bezel): by design;
//   pad     the padding rect (data-pad) of a small hotspot whose drawing touches this one takes it: by design;
//   stolen  anything else: another hotspot's invisible rect, or nothing at all.
// Returns {id: {n, own, under, pad, stolen, by:{what: count}, pt:[x, y] (an own point near the middle of the own points, for a real click)}}.
module.exports = `(() => {
  const host = document.querySelector('#tp .ck7host'), sr = host ? host.shadowRoot : document, svg = sr.querySelector('svg.ck-svg');
  const wr = sr.querySelector('.ck-svgwrap').getBoundingClientRect(), V = [Math.max(0, wr.left), Math.max(0, wr.top), Math.min(innerWidth, wr.right), Math.min(innerHeight, wr.bottom)];
  const covered = (x, y) => !!host && document.elementFromPoint(x, y) !== host;
  const spots = [...sr.querySelectorAll('.hs[data-id]')], owner = (t) => { if (!t || !t.closest) return null; const h = t.closest('.hs[data-id]'); return h ? h.dataset.id : (t.getAttribute && t.getAttribute('data-hit')) || null; };
  const isHitRect = (t) => !!t && t.tagName === 'rect' && t.getAttribute('fill') === 'transparent';
  const inClip = (e, k, sx, sy) => { for (let a = e; a && a !== k.parentNode; a = a.parentNode) { const cp = a.getAttribute && /url\\(#([^)]+)\\)/.exec(a.getAttribute('clip-path') || ''); if (!cp) continue;
      const c = svg.querySelector('clipPath[id="' + cp[1] + '"]'), s = c && c.firstElementChild; if (!s) continue; const p = new DOMPoint(sx, sy).matrixTransform(a.getScreenCTM().inverse()), n = (q) => Number(s.getAttribute(q)) || 0;
      if (s.tagName === 'rect' && !(p.x >= n('x') && p.x <= n('x') + n('width') && p.y >= n('y') && p.y <= n('y') + n('height'))) return false;
      if (s.tagName === 'circle' && Math.hypot(p.x - n('cx'), p.y - n('cy')) > n('r')) return false; } return true; };
  const own = {}, box = {};
  for (const k of spots) { const id = k.dataset.id, pts = [];
    for (const e of k.querySelectorAll('rect,circle,path,line,text,polygon,ellipse')) { if (isHitRect(e)) continue; let bb; try { bb = e.getBBox(); } catch (x) { continue; } if (!bb.width && !bb.height) continue;
      const N = 9, m = e.getScreenCTM(); if (!m) continue;
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const p = new DOMPoint(bb.x + bb.width * (i + 0.5) / (N + 1), bb.y + bb.height * (j + 0.5) / (N + 1));
        const on = e.tagName === 'text' || (e.getAttribute('fill') !== 'none' && e.isPointInFill && e.isPointInFill(p)) || (!!e.getAttribute('stroke') && e.getAttribute('stroke') !== 'none' && e.isPointInStroke && e.isPointInStroke(p));
        if (!on) continue; const q = p.matrixTransform(m); if (q.x <= V[0] + 1 || q.x >= V[2] - 1 || q.y <= V[1] + 1 || q.y >= V[3] - 1) continue; if (!inClip(e, k, q.x, q.y) || covered(q.x, q.y)) continue; pts.push([q.x, q.y]); } }
    own[id] = pts; if (pts.length) box[id] = [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))]; }
  const meet = (a, b) => !!a && !!b && a[0] <= b[2] + 2 && b[0] <= a[2] + 2 && a[1] <= b[3] + 2 && b[1] <= a[3] + 2;
  const out = {};
  for (const k of spots) { const id = k.dataset.id, r = { n: 0, own: 0, under: 0, pad: 0, stolen: 0, by: {}, pt: null }; let cx = 0, cy = 0;
    for (const [x, y] of own[id]) { const t = sr.elementFromPoint(x, y), o = owner(t); r.n++;
      if (o === id) { r.own++; cx += x; cy += y; continue; }
      if (o && !isHitRect(t) && (k.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING)) { r.under++; continue; }
      if (o && isHitRect(t) && t.hasAttribute('data-pad') && meet(box[o], box[id])) { r.pad++; continue; }
      r.stolen++; const w = o || (t ? t.tagName : 'none'); r.by[w] = (r.by[w] || 0) + 1; }
    if (r.own) { cx /= r.own; cy /= r.own; let d = 1e9; for (const [x, y] of own[id]) { if (owner(sr.elementFromPoint(x, y)) !== id) continue; const dd = Math.hypot(x - cx, y - cy); if (dd < d) { d = dd; r.pt = [x, y]; } } }
    out[id] = r; }
  return out; })()`;
