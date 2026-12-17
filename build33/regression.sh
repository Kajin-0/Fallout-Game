#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p tmp proof
trap 'rm -rf tmp tmp-*.cjs' EXIT
sed -e "s|Last_Draw_31.html|Last_Draw_33.html|g;s|h/H<.57|h/H<.62|" ../build31/qa31.cjs >tmp-b31.cjs
sed -e "s|Last_Draw_32.html|Last_Draw_33.html|g;s|'proof'|'tmp/b32'|g" ../build32/qa32.cjs >tmp-b32.cjs
sed -e "s|Last_Draw_30.html|Last_Draw_33.html|g" ../build30/qa30.cjs >tmp-b30.cjs
sed -e "s|Last_Draw_28.html|Last_Draw_33.html|g" ../build28/qa28.cjs >tmp-b28.cjs
sed -e "s|Last_Draw_27.html|Last_Draw_33.html|g;s|'proof'|'tmp/b27'|;s|mixStats.count === 40|mixStats.count === 43|" ../build27/qa27.cjs >tmp-b27.cjs
echo "=== Build 33 3D Radscorpion Atlas, Scale & Live Sting QA ==="
node tmp-b31.cjs
echo "=== Build 32 Classic Fallout 2 Authenticity Regression ==="
node tmp-b32.cjs
echo "=== Build 30 Silent Walk & Encumbrance Regression ==="
node tmp-b30.cjs
echo "=== Build 28 Take All Regression ==="
node tmp-b28.cjs
echo "=== Build 27 Audio/Timing/Cursor/Hex Regression ==="
node tmp-b27.cjs
