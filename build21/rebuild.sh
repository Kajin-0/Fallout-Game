#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

node build21.cjs
sha256sum Last_Draw_21.html > Last_Draw_21.html.sha256

if [[ "${1:-}" == "--verify" ]]; then
  NODE_PATH="${NODE_PATH:-/home/User/lastdraw-15-build/node_modules}" node qa21.cjs
fi

sha256sum Last_Draw_21.html build21.cjs qa21.cjs src/f2.css src/f2.js > SHA256SUMS
echo "Built and checksummed Last_Draw_21.html"
