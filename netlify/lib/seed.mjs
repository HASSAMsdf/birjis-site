// Prepaid "seed" codes: made offline by tools/codes/seed_codes.mjs, redeemed at POST /api/redeem (netlify/lib/commerce.mjs redeemSeed).
// A code is "BRJ-" + 20 Crockford base32 characters in groups of five (BRJ-XXXXX-XXXXX-XXXXX-XXXXX): 20 x 5 = 100 random bits.
// Only sha256("birjis-seed-v1|" + the 20 characters) is committed (netlify/lib/seed-codes.mjs), never a code. There is no salt or
// pepper on purpose (the codes must work without any Netlify setting): with 100 random bits per code, trying codes against the
// published hashes is as hopeless as guessing them at /api/redeem, so a prefix that ties the hash to this use is enough.
// The generator and the server use these same functions, so a student may type the code in any case, with or without the dashes
// or the BRJ prefix, with O for 0 and I or L for 1 (Crockford's look-alikes), and with Arabic-Indic or Persian digits (an Arabic or
// Kurdish phone keyboard types those: they were deleted, so a right code was "invalid" and used up the attempts).
import crypto from "node:crypto";

export const SEED_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";   // Crockford base32: no I, L, O, U
export const SEED_LEN = 20;
const PREFIX = "BRJ", DOMAIN = "birjis-seed-v1|";

/* Arabic-Indic (U+0660-0669) and Persian (U+06F0-06F9) digits as 0-9; everything else unchanged. The codes are ASCII, so a generated
   code normalises exactly as before and no stored hash changes. Shared by seedNorm, normCode (vouchers) and POST /api/redeem. */
export const asciiDigits = (c) => String(c || "").replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) & 15));

/* the 20 code characters, or "" when the input cannot be a seed code */
export function seedNorm(code) {
  let s = asciiDigits(code).toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  if (s.length === SEED_LEN + PREFIX.length && s.startsWith(PREFIX)) s = s.slice(PREFIX.length);
  return s.length === SEED_LEN && [...s].every((c) => SEED_ALPHABET.includes(c)) ? s : "";
}
export const seedHash = (norm) => crypto.createHash("sha256").update(DOMAIN + norm).digest("hex");
/* a new code: 20 random bytes, 5 bits of each (256 is a multiple of 32, so every character is uniform) */
export function newSeedCode() {
  let s = ""; for (const b of crypto.randomBytes(SEED_LEN)) s += SEED_ALPHABET[b & 31];
  return `${PREFIX}-${s.match(/.{5}/g).join("-")}`;
}
