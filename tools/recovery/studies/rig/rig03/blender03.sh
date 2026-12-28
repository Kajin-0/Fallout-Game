#!/usr/bin/env bash
set -eu
# Usage  blender03.sh scene.blend script.py output [options ...]
scene=$1
script=$2
shift 2
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1
exec nice -n 8 "${BL:-$HOME/tools/blender-4.3.2-linux-x64/blender}" --background --factory-startup -noaudio --disable-autoexec -t "${THREADS:-3}" "$scene" --python-exit-code 3 -P "$script" -- "$@"
