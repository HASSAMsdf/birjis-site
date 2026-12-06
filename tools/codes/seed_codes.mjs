#!/usr/bin/env node
// Makes prepaid "seed" codes for POST /api/redeem without the Netlify dashboard (netlify/lib/seed.mjs explains the format and the hash).
//   node tools/codes/seed_codes.mjs --count 50 --sections 1,2,3 --days 365 --owner 1 --batch seed-2026-12 --out ~/birjis-codes.csv
// --count N         section codes (0-500); each one opens --sections for --days days, for one account
// --sections LIST   section ids from content/sections.json, e.g. 1,2,3        --days N   1-730
// --owner 0|1       also one owner code: the account that redeems it becomes the site owner (admin, full rights); works once ever
// --batch NAME      a name for this batch (letters, digits, . _ -); a name already in the module is refused
// --out FILE        the CSV of PLAIN codes (code,kind,sections,days,batch). Must be OUTSIDE the repository and outside ANY git working
//                   tree (another clone or a git worktree too), and must not exist yet; written readable by you only.
//                   Keep it private: whoever has a code can use it.
// --module FILE     the hash module to append to (default netlify/lib/seed-codes.mjs; the tests use a temporary one)
// Appends the hashes to the module (existing entries are kept) and prints counts only, never a code. Commit the module, never the CSV.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
import { newSeedCode, seedNorm, seedHash } from "../../netlify/lib/seed.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SECTIONS = JSON.parse(fs.readFileSync(path.join(ROOT, "content/sections.json"), "utf8")).map((s) => s.id);
const MARK = "export const SEED_CODES";
const die = (msg, code = 2) => { console.error("seed_codes: " + msg); process.exit(code); };
const show = (p) => { const r = path.relative(process.cwd(), p); return r && !r.startsWith("..") && !path.isAbsolute(r) ? r : p; };

const args = {}; const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const m = /^--([a-z]+)(?:=(.*))?$/.exec(argv[i]); if (!m) die(`unexpected argument ${JSON.stringify(argv[i])} (see the top of this file)`);
  if (m[1] === "help") { console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).map((l) => l.slice(3)).join("\n")); process.exit(0); }
  args[m[1]] = m[2] ?? argv[++i];
}
for (const k of Object.keys(args)) if (!["count", "sections", "days", "owner", "batch", "out", "module"].includes(k)) die(`unknown option --${k}`);
const int = (k, def) => { const v = args[k] ?? def; if (!/^\d+$/.test(String(v))) die(`--${k} must be a whole number`); return Number(v); };
const count = int("count", 0), owner = int("owner", 0);
if (count > 500) die("--count is at most 500"); if (owner > 1) die("--owner is 0 or 1 (one owner code per batch)");
if (count + owner < 1) die("nothing to make: give --count and/or --owner 1");
let sections = [], days = 0;
if (count) {
  sections = [...new Set(String(args.sections ?? "").split(/[\s,]+/).filter(Boolean).map(Number))];
  if (!sections.length || !sections.every((s) => SECTIONS.includes(s))) die(`--sections must list ids from content/sections.json (${SECTIONS.join(",")})`);
  sections.sort((a, b) => a - b); days = int("days"); if (days < 1 || days > 730) die("--days is 1-730");
}
const batch = String(args.batch ?? ""); if (!/^[A-Za-z0-9][A-Za-z0-9._-]{1,47}$/.test(batch)) die("--batch: 2-48 letters, digits, dot, dash or underscore");
if (!args.out) die("--out FILE is required (outside the repository and any other git working tree)");

// the plain codes never go inside the repository: resolve symlinks of the deepest existing folder, then compare with the repo root
function real(p) {
  let cur = path.resolve(p); const rest = [];
  while (!fs.existsSync(cur)) { rest.unshift(path.basename(cur)); const up = path.dirname(cur); if (up === cur) break; cur = up; }
  return path.join(fs.realpathSync(cur), ...rest);
}
const repo = fs.realpathSync(ROOT), out = real(args.out), rel = path.relative(repo, out);
if (rel === "" || !(rel === ".." || rel.startsWith(".." + path.sep) || path.isAbsolute(rel))) die(`refusing --out inside the repository (${out}): plain codes must never be committed`);
// nor inside ANY git working tree: another clone of this repository has a .git folder, a git worktree a .git file, and git add -A there
// would commit the plain codes (the owner code too). Walk up from the folder of --out to the filesystem root.
for (let d = path.dirname(out); ; d = path.dirname(d)) {
  if (lexists(path.join(d, ".git"))) die(`refusing --out inside a git working tree (${d} has .git): plain codes must never be committed. Pick a folder that is not inside any git working tree`);
  if (path.dirname(d) === d) break;
}
if (!fs.existsSync(path.dirname(out)) || !fs.statSync(path.dirname(out)).isDirectory()) die(`the folder of --out does not exist: ${path.dirname(out)}`);
if (fs.existsSync(out) || lexists(out)) die(`--out already exists, refusing to overwrite: ${out}`);
function lexists(p) { try { fs.lstatSync(p); return true; } catch { return false; } }   // exists, without following a symlink (a dangling one counts)

const modPath = path.resolve(args.module || path.join(ROOT, "netlify/lib/seed-codes.mjs"));
const DEFAULT_HEAD = "// Prepaid seed codes: sha256 hashes only (netlify/lib/seed.mjs), written by tools/codes/seed_codes.mjs.\n";
let head = DEFAULT_HEAD, existing = [];
if (fs.existsSync(modPath)) {
  const src = fs.readFileSync(modPath, "utf8"), at = src.indexOf(MARK); if (at < 0) die(`${modPath} has no "${MARK}"`);
  head = src.slice(0, at);
  existing = (await import(pathToFileURL(modPath).href + "?t=" + Date.now())).SEED_CODES;
  if (!Array.isArray(existing) || !existing.every((e) => e && /^[0-9a-f]{64}$/.test(e.h) && ["sections", "owner"].includes(e.kind))) die(`${modPath}: unexpected content, not touching it`);
  if (existing.some((e) => e.batch === batch)) die(`batch "${batch}" is already in ${show(modPath)}: choose another name`);
}

const seen = new Set(existing.map((e) => e.h)), rows = [], entries = [];
const make = (kind) => {
  for (;;) { const code = newSeedCode(), n = seedNorm(code); if (n.length !== 20) die("internal: a generated code does not normalise", 1);
    const h = seedHash(n); if (seen.has(h)) continue; seen.add(h);
    entries.push(kind === "owner" ? { h, kind, batch } : { h, kind, sections, days, batch });
    rows.push([code, kind, kind === "owner" ? "" : sections.join(" "), kind === "owner" ? "" : days, batch].join(",")); return; }
};
for (let i = 0; i < count; i++) make("sections"); if (owner) make("owner");

// the CSV first (exclusive create, mode 600); if the module cannot be written the CSV is removed again, so no code exists half-made
fs.writeFileSync(out, "code,kind,sections,days,batch\n" + rows.join("\n") + "\n", { flag: "wx", mode: 0o600 });
const all = [...existing, ...entries];
const body = all.length ? `${MARK} = [\n${all.map((e) => "  " + JSON.stringify(e) + ",").join("\n")}\n];\n` : `${MARK} = [];\n`;
try { const tmp = `${modPath}.tmp-${process.pid}`; fs.writeFileSync(tmp, head + body); fs.renameSync(tmp, modPath); }
catch (e) { fs.rmSync(out, { force: true }); die(`could not write ${modPath} (${e.message}); nothing was made`, 1); }

console.log(`seed codes, batch ${batch}: ${count} section code(s)${count ? ` (sections ${sections.join(",")}, ${days} days each)` : ""}${owner ? " + 1 owner code" : ""}`);
console.log(`  hashes appended to ${show(modPath)} (now ${all.length} entries): commit this file`);
console.log(`  plain codes in ${out} (readable by you only): keep it private, never commit it`);
