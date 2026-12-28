#!/usr/bin/env bash
# Local, from the frozen controls and supplied references. Scratch outputs only.
set -euo pipefail
cd "$(dirname "$0")"
export PATH="$HOME/venvs/plotting/bin:$PATH"
export THREADS="${THREADS:-4}" PYTHONDONTWRITEBYTECODE=1
export OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 OMP_NUM_THREADS=1 NUMEXPR_NUM_THREADS=1
[[ "$THREADS" =~ ^[1-4]$ ]]
export TMPDIR="$(mktemp -d /tmp/rig05-build.XXXXXXXX)"
S="$TMPDIR"
echo "Building in $S"
mkdir -p "$S/bin" "$S/verified"
g++ -std=c++17 -fPIC -shared -O3 ../rig03/surface.cpp -o "$S/bin/surface.so"
g++ -std=c++17 -fPIC -shared -O3 solid.cpp -o "$S/bin/solid.so"
ST="../t51b-motion-study/T51b_Motion.blend"
python anatomy.py "$S/atelier"
./runbl "$ST" build.py "$S/dressed" "$S/atelier" --human
python glove.py "$S/dressed" "$S/atelier"
python gaskets.py "$S/dressed" "$S/atelier"
./runbl "$ST" build.py "$S/clay" "$S/atelier"
./runbl "$ST" build.py "$S/source" "$S/atelier" --lit
./runbl "$S/source/standing.blend" brackets.py "$S/jointed"
./runbl "$S/jointed/standing.blend" animate.py "$S/Last_Draw_Rig05.blend" "$S/travel.json" data/walk-fit.json
./runbl "$S/Last_Draw_Rig05.blend" verify.py "$S/verified" "$S/jointed" "$S/reopened.json"
python repeat.py "$S"
echo "Verified $S/Last_Draw_Rig05.blend"
