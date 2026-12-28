#!/usr/bin/env bash
# Replay only signed-off coefficients in a new scratch directory. No fitting.
set -euo pipefail
cd "$(dirname "$0")"
export PATH="$HOME/venvs/plotting/bin:$PATH"
export BL="${BL:-$HOME/tools/blender-4.3.2-linux-x64/blender}"
export FF="${FF:-$(find $HOME/.venvs/calcura-room-assets/lib -name 'ffmpeg-linux*' -type f -print -quit)}"
export THREADS="${THREADS:-4}"
[[ "$THREADS" =~ ^[1-4]$ ]] && [[ -x "$BL" ]] || exit 2
export OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 OMP_NUM_THREADS=1 NUMEXPR_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
unset RIG06_CONTROL
t="$(mktemp -d /tmp/draw06.XXXXXXXX)"
export TMPDIR="$t" RIG06_REVIEW="$t/review"
echo "Rebuilding in $t"
dst="$RIG06_REVIEW"
mkdir -p "$t/bin"
g++ -O3 -std=c++17 -fPIC -shared ../rig03/surface.cpp -o "$t/bin/surface.so"
g++ -O3 -std=c++17 -fPIC -shared solid.cpp -o "$t/bin/solid.so"
previous=../rig05/review/Last_Draw_Rig05.blend
./runbl "$previous" origin.py "$t/base"
RIG06_CONTROL=05 ./runbl "$previous" verify.py "$t/control" "$t/base" "$t/previous.json"
RIG06_CONTROL=05 python baseline.py
python -c 'from grid import *; assert read(T/"baseline.json")==read(R/"data/rig05.json")'
python shape.py "$t/base" "$t/S3" both apply
./freeze.sh "$t/S3"
scene="$dst/Last_Draw_Rig06.blend"
m="$dst/measurements"
python - <<'PY'
from grid import *
old,new=(read(d/'measurements/reopened.json') for d in [R/'review',T/'review'])
for k in ('geometry','topology','bones','files','actions','lights','camera','profiles','constraints'):
    assert old[k]==new[k],k
for g in ('suit','human'):
    for mode in ('cycle','passage'):
        assert new[g][mode]['lengthError']<1e-5
print('Rebuilt the saved geometry, hierarchy, packed sources and actions.')
PY
if [[ "${1:-full}" == scene ]]; then exit 0; fi
[[ -x "$FF" ]] || exit 2
./neutral.sh "$scene" "$dst"
python landmarks.py "$t/verified" "$dst"
./runbl "$scene" expose.py "$t/plates" "$t/verified" native
python walkscore.py "$t/plates/native" "$t/verified" "$m/walk"
python metrology.py "$t/verified" "$m"
./contacts.sh
python probe.py "$t/verified" "$m/contacts"
python boards.py
python panels.py
python compare.py
./runbl "$scene" expose.py "$t/plates" "$t/verified" walk film
./runbl "$scene" turns.py "$t/turns"
python plates.py
python collect_png.py
python movie.py
python decode.py
(
  cd "$dst"
  find . -type f ! -name SHA256SUMS -print0 | LC_ALL=C sort -z | xargs -0 sha256sum > SHA256SUMS
  sha256sum --quiet -c SHA256SUMS
)
echo "Rebuilt review in $dst"
