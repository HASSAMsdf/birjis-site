// Reads the trial Cessna's outside (site/v2/viewer/c172-shell.bin, written by tools/c172/trial_shell.mjs) into plain arrays.
// No three.js here: model.js turns the pieces into meshes, on r187 in the viewer and on r128 in the app.
//   decodeShell(bytes: Uint8Array) -> { v, hinges, marks, colours: { paint: [hex, roughness, metalness], ... }, pieces: [{ part, name, mat, frame, position: Float32Array, normal: Float32Array, index }] }
//   shellBytes(base64) -> Uint8Array (the app carries the file as base64 text; no atob, so it also runs in node's vm)
export function decodeShell(bytes) {
  if (!bytes || bytes.length < 8) throw new Error("c172 shell: no data");
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (String.fromCharCode(u8[0], u8[1], u8[2], u8[3]) !== "B7SH") throw new Error("c172 shell: not a shell file");
  const hl = dv.getUint32(4, true); let txt = ""; for (let i = 0; i < hl; i++) txt += String.fromCharCode(u8[8 + i]);
  const head = JSON.parse(decodeURIComponent(escape(txt)));
  if (head.v !== 1) throw new Error("c172 shell: version " + head.v);
  const base = 8 + hl, al = (n) => n + ((4 - (n % 4)) % 4), copy = (T, at, n) => { const o = new T(n); const src = new T(u8.buffer.slice(u8.byteOffset + at, u8.byteOffset + at + n * T.BYTES_PER_ELEMENT)); o.set(src); return o; };
  const pieces = head.pieces.map((p) => {
    const n = p.nv, b = p.box; let at = base + p.off;
    const q = copy(Int16Array, at, n * 3); at += al(n * 6);
    const o = copy(Int16Array, at, n * 2); at += al(n * 4);
    const index = copy(p.i32 ? Uint32Array : Uint16Array, at, p.ni);
    const position = new Float32Array(n * 3), normal = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      for (let a = 0; a < 3; a++) position[i * 3 + a] = b[a] + ((q[i * 3 + a] + 32768) / 65535) * (b[a + 3] - b[a]);
      let x = o[i * 2] / 32767, y = o[i * 2 + 1] / 32767; const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) { const ox = x; x = (1 - Math.abs(y)) * (ox >= 0 ? 1 : -1); y = (1 - Math.abs(ox)) * (y >= 0 ? 1 : -1); }
      const l = Math.hypot(x, y, z) || 1; normal[i * 3] = x / l; normal[i * 3 + 1] = y / l; normal[i * 3 + 2] = z / l;
    }
    return { part: p.part, name: p.name, mat: p.mat, frame: p.frame, position, normal, index };
  });
  return { v: head.v, glb_sha256: head.glb_sha256, tx: head.tx, hinges: head.hinges, marks: head.marks, colours: head.colours, pieces };
}

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
export function shellBytes(b64) {
  const T = new Uint8Array(128); for (let i = 0; i < 64; i++) T[B64.charCodeAt(i)] = i;
  const s = b64.replace(/[^A-Za-z0-9+/]/g, ""), n = Math.floor((s.length * 3) / 4), out = new Uint8Array(n); let o = 0;
  for (let i = 0; i < s.length; i += 4) {
    const a = T[s.charCodeAt(i)], b = T[s.charCodeAt(i + 1)], c = i + 2 < s.length ? T[s.charCodeAt(i + 2)] : 0, e = i + 3 < s.length ? T[s.charCodeAt(i + 3)] : 0, v = (a << 18) | (b << 12) | (c << 6) | e;
    if (o < n) out[o++] = (v >> 16) & 255; if (o < n) out[o++] = (v >> 8) & 255; if (o < n) out[o++] = v & 255;
  }
  return out;
}
