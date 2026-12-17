#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

node build25.cjs
sha256sum Last_Draw_25.html > Last_Draw_25.html.sha256

if [[ "${1:-}" == "--verify" ]]; then
  NODE_PATH="${NODE_PATH:-/home/User/lastdraw-15-build/node_modules}" node qa25.cjs
fi

sha256sum Last_Draw_25.html build25.cjs qa25.cjs src/audio25.js > SHA256SUMS
echo "Built and checksummed Last_Draw_25.html"
