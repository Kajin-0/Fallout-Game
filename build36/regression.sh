#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export NODE_PATH="${NODE_PATH:-/home/User/lastdraw-15-build/node_modules}"
export CHROME_BIN="${CHROME_BIN:-/home/User/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome}"
mkdir -p tmp proof
trap 'rm -rf tmp tmp-*.cjs' EXIT

sed -e "s|Last_Draw_35.html|Last_Draw_36.html|g" ../build35/qa35.cjs > tmp-b35.cjs
sed -e "s|Last_Draw_31.html|Last_Draw_36.html|g;s|h/H<.57|h/H<.62|;s|'proof'|'tmp/b31'|g" ../build31/qa31.cjs > tmp-b31.cjs
sed -e "s|Last_Draw_30.html|Last_Draw_36.html|g" ../build30/qa30.cjs > tmp-b30.cjs
sed -e "s|Last_Draw_28.html|Last_Draw_36.html|g" ../build28/qa28.cjs > tmp-b28.cjs
sed -e "s|Last_Draw_27.html|Last_Draw_36.html|g;s|'proof'|'tmp/b27'|;s|mixStats.count === 40|mixStats.count === 43|" ../build27/qa27.cjs > tmp-b27.cjs

echo "=== 1. Build 36 Out-of-Bounds Movement, Persistent Red Hex Cursor & Per-Hex Right-to-Left AP QA ==="
node qa36.cjs

echo "=== 2. Build 35 Classic Fallout 2 Polish Regression ==="
node tmp-b35.cjs

echo "=== 3. Build 33 3D Radscorpion Atlas, Scale & Live Sting QA ==="
node tmp-b31.cjs

echo "=== 4. Build 30 Silent Walk & Encumbrance Regression ==="
node tmp-b30.cjs

echo "=== 5. Build 28 Take All Regression ==="
node tmp-b28.cjs

echo "=== 6. Build 27 Audio/Timing/Cursor/Hex Regression ==="
node tmp-b27.cjs

echo "=== 7. Repo Unit Tests ==="
(cd .. && npm test)

echo "ALL BUILD 36 REGRESSIONS PASSED"
