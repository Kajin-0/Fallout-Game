#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p tmp
trap 'rm -f tmp-b26.cjs tmp-b30.cjs tmp-suite.sh' EXIT
sed -e 's|Last_Draw_26.html|Last_Draw_31.html|g' -e "s|'proof'|'tmp'|g" -e 's/s\[0\]===14\*256\&\&s\[1\]===205\*r/s[0]===adultFrames31.pool[r][0][0]\&\&s[1]===adultFrames31.pool[r][0][1]/' ../build26/qa26.cjs >tmp-b26.cjs
sed 's/Last_Draw_30.html/Last_Draw_31.html/g' ../build30/qa30.cjs >tmp-b30.cjs
sed -e 's/Last_Draw_30.html/Last_Draw_31.html/g' -e 's/node qa30.cjs/node tmp-b30.cjs/' ../build30/regression.sh >tmp-suite.sh
# Build 28 uses catalog order, with currency first. Overflow quantities are checked on the next line.
sed -i "29c\ await wait(()=>modal.open\&\&document.querySelectorAll('.well:not(.right) [data-loot]').length===6\&\&document.querySelector('.well.right .empty')\&\&document.querySelector('.well:not(.right) [data-loot]').dataset.loot==='caps');" tmp-b26.cjs
node tmp-b26.cjs
# Keep the inherited byte checks on all unrelated assets. Compare the new bank with the committed atlas.
sed -i '/^node tmp-b25.cjs/i node adapt-test.cjs' tmp-suite.sh
bash tmp-suite.sh
