// A local server that answers like Netlify does for dist/site: directory pages, _redirects, the Cache-Control lines of _headers, ETag + 304,
// and the site's own 404 page. Used by scripts/deploy-check.mjs and tests/rescue_test.mjs.
//   const s = await serve(dir); s.url; s.hits (paths asked for); s.hook = (req, res, path) => true when it answered itself; s.dir = another folder; s.close()
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import zlib from "node:zlib";
const T = { ".html": "text/html; charset=UTF-8", ".js": "text/javascript; charset=UTF-8", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain; charset=UTF-8", ".bin": "application/octet-stream", ".glb": "model/gltf-binary" };
const rules = (dir) => { const f = path.join(dir, "_headers"), out = []; if (!fs.existsSync(f)) return out; let cur = null;
  for (const l of fs.readFileSync(f, "utf8").split("\n")) { if (/^\//.test(l)) out.push(cur = { p: l.trim(), h: {} }); else if (cur && /^\s+\S+:/.test(l)) { const i = l.indexOf(":"); cur.h[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim(); } } return out; };
const redirects = (dir) => { const f = path.join(dir, "_redirects"); return fs.existsSync(f) ? fs.readFileSync(f, "utf8").split("\n").filter((l) => /^\//.test(l)).map((l) => l.trim().split(/\s+/)) : []; };
const hit = (rule, p) => (rule.endsWith("/*") ? p.startsWith(rule.slice(0, -1)) : rule === p);
export async function serve(dir) {
  const s = { dir, hits: [], hook: null };
  const srv = http.createServer((q, r) => {
    const p = decodeURIComponent(q.url.split("?")[0]); s.hits.push(q.method + " " + q.url);
    if (s.hook && s.hook(q, r, p)) return;
    const rd = redirects(s.dir).find((x) => x[0] === p); if (rd) { r.writeHead(+rd[2] || 301, { location: rd[1] }); return r.end(); }
    let f = path.join(s.dir, p); if (!f.startsWith(s.dir)) { r.writeHead(400); return r.end(); }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) { if (!p.endsWith("/")) { r.writeHead(301, { location: p + "/" }); return r.end(); } f = path.join(f, "index.html"); }
    const found = fs.existsSync(f) && !/\/(_headers|_redirects)$/.test(f), body = fs.readFileSync(found ? f : path.join(s.dir, "404.html")), tag = '"' + crypto.createHash("sha1").update(body).digest("hex") + '"';
    const h = { "content-type": T[path.extname(found ? f : "x.html")] || "application/octet-stream", "cache-control": "public,max-age=0,must-revalidate", etag: tag };
    for (const x of rules(s.dir)) if (hit(x.p, p)) Object.assign(h, x.h);
    if (found && q.headers["if-none-match"] === tag) { r.writeHead(304, h); return r.end(); }
    if (/gzip/.test(q.headers["accept-encoding"] || "") && /text|javascript|json|xml/.test(h["content-type"])) { h["content-encoding"] = "gzip"; r.writeHead(found ? 200 : 404, h); return r.end(zlib.gzipSync(body, { level: 1 })); }
    r.writeHead(found ? 200 : 404, h); r.end(body);
  });
  await new Promise((o) => srv.listen(0, "127.0.0.1", o)); s.url = `http://127.0.0.1:${srv.address().port}`; s.close = () => { srv.closeAllConnections?.(); srv.close(); }; return s;
}
