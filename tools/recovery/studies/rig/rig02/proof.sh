#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
cd "$here"
work=$1; delivery=$2
: "${PY:=python3}"
: "${BLENDER:=$HOME/tools/blender-4.3.2-linux-x64/blender}"
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
mkdir -p "$work" "$delivery/checks"
reopen(){
  timeout -k 10 180 nice -n 8 "$BLENDER" -b --factory-startup -noaudio --disable-autoexec -t "${THREADS:-4}" "$delivery/character.blend" --python-exit-code 2 -P "$@"
}
reopen audit.py -- "$work" > "$work/proof.log" 2>&1 || { tail -20 "$work/proof.log"; exit 1; }
grep -E 'OBSERVED|VERIFIED' "$work/proof.log"
reopen render.py -- "$work" saved example.json > "$work/strip.log" 2>&1 || { tail -20 "$work/strip.log"; exit 1; }
grep 'TOTAL' "$work/strip.log"
"$PY" inspect_scene.py "$work" "$delivery"
