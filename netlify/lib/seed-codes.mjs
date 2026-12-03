// Prepaid "seed" codes (owner's decision, docs/OWNER-QUESTIONS.md section 18): ONLY their sha256 hashes (netlify/lib/seed.mjs),
// never a code. Written by tools/codes/seed_codes.mjs, which puts the plain codes in a CSV outside the repository; do not edit by hand.
//   { h, kind: "sections", sections: [1, 2, 3], days: 365, batch }   opens those sections for that many days, once (one account)
//   { h, kind: "owner", batch }                                        makes the account that redeems it the site owner, once ever
// A plain JS module (not a JSON file read at run time) so the function bundler includes it in the server functions; it is never
// copied to dist/site.
export const SEED_CODES = [];
