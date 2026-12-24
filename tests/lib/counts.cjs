// How many Cessna parts and lessons there are, counted from the catalogs (content/catalog/*.json): the expansions append to them, so no
// test writes a number. {PARTS, GROUPS (of parts), ENG, PIL, LESSONS}
const fs = require('fs'), path = require('path'), rd = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '../../content/catalog', f), 'utf8'));
const P = rd('parts.json').parts, PARTS = P.length, GROUPS = new Set(P.map((p) => p.group)).size, ENG = rd('engineer.json').length, PIL = rd('pilot.json').length;
module.exports = { PARTS, GROUPS, ENG, PIL, LESSONS: ENG + PIL };
