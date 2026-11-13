#!/bin/bash
# The one command: build, validate the HTML, check the links, open every section in a browser (Arabic + English, 360 px + 1280 px).
# Needs: python3, node >= 22, `npm ci` (three.js for the tests, html-validate) and Playwright with its Chromium.
set -e
cd "$(dirname "$0")"
[ -d node_modules/html-validate ] || npm ci
./build.sh
python3 tools/mksite.py
npx html-validate dist/site/index.html && echo "HTML OK"
python3 tools/check_links.py
node tests/smoke.js "$@"
echo "ALL CHECKS PASSED"
