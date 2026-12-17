#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

node build23.cjs
sha256sum Last_Draw_23.html > Last_Draw_23.html.sha256

if [[ "${1:-}" == "--verify" ]]; then
  NODE_PATH="${NODE_PATH:-/home/User/lastdraw-15-build/node_modules}" node qa23.cjs
fi

sha256sum Last_Draw_23.html build23.cjs qa23.cjs src/audio23.js > SHA256SUMS
echo "Built and checksummed Last_Draw_23.html"
