#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p tmp
sed -e "s|Last_Draw_28.html|Last_Draw_29.html|g" ../build28/qa28.cjs >tmp-b28.cjs
sed -e "s|Last_Draw_27.html|Last_Draw_29.html|g;s|'proof'|'tmp/b27'|;s|mixStats.count === 40|mixStats.count === 43|" ../build27/qa27.cjs >tmp-b27.cjs
sed -e "s|Last_Draw_25.html|../Last_Draw_29.html|g;s|../Fallout-Game/Last_Draw_24.html|../Last_Draw_28.html|;s|../lastdraw-19/src/browser.cjs|../build22/browser.cjs|;s|'proof'|'tmp/b25'|;s|assert.equal(live.count, 40|assert.equal(live.count, 43|" ../build25/qa25.cjs >tmp-b25.cjs
echo "=== Build 29 QA ==="
node qa29.cjs
echo "=== Build 28 Take All Regression ==="
node tmp-b28.cjs
echo "=== Build 27 Audio/Timing/Cursor/Hex Regression ==="
node tmp-b27.cjs
echo "=== Build 25 Audio Regression ==="
node tmp-b25.cjs
rm -rf tmp tmp-b28.cjs tmp-b27.cjs tmp-b25.cjs
