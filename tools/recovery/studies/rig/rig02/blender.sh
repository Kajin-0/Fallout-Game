#!/usr/bin/env bash
set -euo pipefail
: "${BLENDER:=$HOME/tools/blender-4.3.2-linux-x64/blender}"
dir=$1
mode=$2
shift 2
mkdir -p "$dir"
timeout -k 15 "${LIMIT:-180}" nice -n 8 "$BLENDER" -b --factory-startup -noaudio --disable-autoexec -t "${THREADS:-4}" --python-exit-code 2 -P render.py -- "$dir" "$mode" "$@" > "$dir/$mode.log" 2>&1 || { tail -24 "$dir/$mode.log"; exit 1; }
grep -E 'BENCH|PROGRESS|TOTAL|SEARCH|DONE|FAIL|RESULT' "$dir/$mode.log" |tail -16 || true
date -u
