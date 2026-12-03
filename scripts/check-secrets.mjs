#!/usr/bin/env node
// npm run check:secrets — scans every file git tracks (or would add) for things that look like secrets. Run before each commit.
// gitleaks is not installed in this environment, so these are the usual patterns; .env files must never be tracked.
import { execFileSync } from "node:child_process"; import fs from "node:fs";
// -z: without it git prints a path with non-ASCII letters (an Arabic file name) or a double quote C-quoted ("docs/\330\243..."), the
// existsSync filter below then dropped it and its secrets were never scanned (security review)
const files = execFileSync("git", ["ls-files", "-z", "-co", "--exclude-standard"], { encoding: "utf8" }).split("\0").filter(Boolean)
  .filter((f) => !/^(node_modules|dist|build)\//.test(f) && !/\.(png|jpe?g|woff2?|glb|ktx2|pdf|ico)$/i.test(f) && fs.existsSync(f) && fs.statSync(f).size < 5e6);
const P = [
  [/sk-ant-[A-Za-z0-9_\-]{20,}/, "Anthropic API key"], [/AKIA[0-9A-Z]{16}/, "AWS key"], [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, "private key"],
  [/gh[pousr]_[A-Za-z0-9]{30,}/, "GitHub token"], [/xox[abpr]-[A-Za-z0-9-]{10,}/, "Slack token"], [/AIza[0-9A-Za-z_\-]{35}/, "Google API key"],
  [/\b(?:SESSION_SECRET|ZAINCASH_SECRET|ZAINCASH_CLIENT_SECRET|ZAINCASH_API_KEY|QICARD_PASSWORD|VOUCHER_PEPPER|ANTHROPIC_API_KEY)\s*[=:]\s*["']?[A-Za-z0-9+/_\-]{16,}/, "secret assigned a value"],
  [/\bpassword\s*[=:]\s*["'][A-Za-z0-9!@#$%^&*_\-]{8,}["']/i, "hard-coded password"],
  // a plain prepaid code (tools/codes/seed_codes.mjs); the documented placeholder BRJ-XXXXX-XXXXX-XXXXX-XXXXX is allowed. "path": only a
  // test file's path can exempt it (TEST_FILE), never a word on the line ("my test code BRJ-..." in a note is still a real code) nor a word
  // inside the path (docs/latest-codes.md, contest/, attestation.md, codes.example.md). No \b: x_BRJ-... and BRJ-...x hold a code too
  [/BRJ(?!(?:-X{5}){4})(-[0-9A-HJKMNP-TV-Z]{5}){4}/, "plain prepaid code (BRJ-)", "path"],
];
const SKIP = /check-secrets|example|test|fake|forged|dummy|correct-horse/i;   // test files and obvious placeholders
// a test file: a script (.js .mjs .cjs .ts .mts .cts .jsx .tsx .py .sh) under a folder named tests, test or __tests__, or named like x_test.mjs,
// x-test.js, x.test.js or x.spec.mjs. Any other file is never one, whatever its name or folder: docs/codes-test.md, docs/codes.spec.txt,
// notes/test/codes.md and tests/fixture.json are scanned (security review nit: the name alone exempted them, whatever the extension)
const TEST_FILE = /(?:(?:^|\/)(?:tests?|__tests__)\/(?:[^/]+\/)*[^/]+|[._-](?:test|spec))\.(?:[cm]?[jt]s|[jt]sx|py|sh)$/i;
const bad = [];
for (const f of files) { if (/^\.env(\.|$)/.test(f) && f !== ".env.example") { bad.push(`${f}: .env file is tracked`); continue; }
  const t = fs.readFileSync(f, "utf8"); t.split("\n").forEach((line, i) => { for (const [re, what, only] of P) if (re.test(line) && !(only === "path" ? TEST_FILE.test(f) : SKIP.test(f + line))) bad.push(`${f}:${i + 1}: ${what}`); }); }
bad.forEach((b) => console.log("SECRET?", b));
console.log(bad.length ? `check:secrets FAILED: ${bad.length}` : `check:secrets OK: ${files.length} files scanned`); process.exit(bad.length ? 1 : 0);
