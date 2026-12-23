// How many Cessna parts and lessons there are, counted from the catalogs (content/catalog/*.json): the expansions append to them, so no
// test writes a number. {PARTS, ENG, PIL, LESSONS}
const fs = require('fs'), path = require('path'), rd = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '../../content/catalog', f), 'utf8'));
const PARTS = rd('parts.json').parts.length, ENG = rd('engineer.json').length, PIL = rd('pilot.json').length;
module.exports = { PARTS, ENG, PIL, LESSONS: ENG + PIL };
