#!/bin/bash
set -eu
cd "$(dirname "$0")"
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=2
mkdir -p tmp art
run(){
 for k in "$@"; do
 ../../lastdraw-15-build/blender-4.4.3-linux-x64/blender -b --disable-autoexec -t 2 "../../lastdraw-20/actions/Actions20_$k.blend" --python-exit-code 1 -P src/sweep.py -- "$k" sweep >"tmp/$k.log" 2>&1 || { tail "tmp/$k.log";return 1; }
 done
}
run Metal & a=$!
run Leather Jacket & b=$!
run T51b & c=$!
run Combat & d=$!
for pid in "$a" "$b" "$c" "$d"; do wait "$pid"; done
echo RENDERS_OK
