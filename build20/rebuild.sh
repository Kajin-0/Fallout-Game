#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

node build20.cjs
sha256sum Last_Draw_20.html > Last_Draw_20.html.sha256

if [[ "${1:-}" == "--verify" ]]; then
  NODE_PATH="${NODE_PATH:-/home/User/lastdraw-15-build/node_modules}" node qa20.cjs
fi

sha256sum Last_Draw_20.html build20.cjs qa20.cjs src/ce.css src/ce.js src/audio16.js > SHA256SUMS
echo "Built and checksummed Last_Draw_20.html"
