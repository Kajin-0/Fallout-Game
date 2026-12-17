#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p tmp
sed -e "s|Last_Draw_26.html|Last_Draw_27.html|g;s|'proof'|'tmp/b26'|" ../build26/qa26.cjs >tmp-b26.cjs
sed -e "s|Last_Draw_25.html|../Last_Draw_27.html|g;s|../Fallout-Game/Last_Draw_24.html|../Last_Draw_26.html|;s|../lastdraw-19/src/browser.cjs|../build22/browser.cjs|;s|'proof'|'tmp/b25'|" ../build25/qa25.cjs >tmp-b25.cjs
sed -e "s|Last_Draw_22.html|Last_Draw_27.html|g;s|./browser.cjs|../build22/browser.cjs|;s|'proof'|'tmp/b22'|g;s|proof/kicks|tmp/b22/kicks|;s|await click('.take')|await click('.take');await wait(()=>!modal.open)|" ../build22/qa.cjs >tmp-b22.cjs
echo "=== Build 27 QA ==="
node qa27.cjs
echo "=== Build 26 Regression ==="
node tmp-b26.cjs
echo "=== Build 25 Audio Regression ==="
node tmp-b25.cjs
echo "=== Build 22 Gameplay Regression ==="
node tmp-b22.cjs
rm -rf tmp tmp-b26.cjs tmp-b25.cjs tmp-b22.cjs
