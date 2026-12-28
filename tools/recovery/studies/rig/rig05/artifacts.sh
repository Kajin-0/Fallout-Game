#!/usr/bin/env bash
# Re-render the documented review from a successful rebuild.sh directory.
# All derived files stay in that scratch build. Run from this feature tree.
set -euo pipefail
cd "$(dirname "$0")"
S=$(realpath "${1:?Supply the scratch directory printed by rebuild.sh}")
[[ "$S" == /tmp/rig05-build.* && -f "$S/repeat.json" ]]
export PATH="$HOME/venvs/plotting/bin:$PATH"
export TMPDIR="$S" RIG05_REVIEW="$S/review" PYTHONDONTWRITEBYTECODE=1
export OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 OMP_NUM_THREADS=1 NUMEXPR_NUM_THREADS=1
export THREADS="${THREADS:-4}"
[[ "$THREADS" =~ ^[1-4]$ ]]
if [[ -z "${FF:-}" ]]; then
    FF=$(find $HOME/.venvs/calcura-room-assets/lib -name 'ffmpeg-linux*' -type f -print -quit)
    export FF
fi
[[ -x "$FF" ]]
A="$RIG05_REVIEW"
M="$A/measurements"
mkdir -p "$M/contacts" "$S/04"
cp "$S"/{reopened,travel}.json "$M/"
cp "$S/repeat.json" "$M/rebuild.json"
cp "$S/Last_Draw_Rig05.blend" "$A/"
old="../rig04/review/T51b_Rig04.blend"
scene="$A/Last_Draw_Rig05.blend"
angles=(SE E NE SW W NW)
./runbl "$old" prior.py "$S/04"
./runbl "$old" study.py "$A/clay/rig04" 04 pose 3 20 "${angles[@]}" --clay
for look in human suit; do
    ./runbl "$S/clay/standing.blend" study.py "$A/clay/$look" "$look" pose 3 22 "${angles[@]}"
    ./runbl "$S/clay/standing.blend" study.py "$M/native/$look" "$look" stance 32
done
./runbl "$S/clay/standing.blend" study.py "$A/clay/human" human face
./runbl "$S/clay/standing.blend" study.py "$A/clay/liner" liner pose 3 18 "${angles[@]}"
python landmarks.py "$S/clay" "$A"
python boards.py
python boards.py "$S/clay" "$S/04"
./runbl "$scene" sweep.py "$M/contacts/hits-21.json" 21 .5 33
./runbl "$scene" sweep.py "$M/contacts/hits-22.json" 22 .5 169
python interference.py "$S/jointed" data/walk-fit.json "$M/contacts/analytical-40ms.json"
python occupancy.py "$S/verified" "$M/contacts/stock.json"
python ground.py "$S/verified" "$M/floor"
./runbl "$scene" expose.py "$S/plates" "$S/verified" native
python walkscore.py "$S/plates/native" "$S/verified" "$M/walk"
python metrology.py "$S/verified" "$M"
python panels.py
./runbl "$S/source/standing.blend" turns.py "$S/turns"
./runbl "$scene" turns.py "$S/cold-rest" 0 1
./runbl "$scene" turns.py "$S/cold-rest" 80 81
python cold.py
./runbl "$scene" expose.py "$S/plates" "$S/verified" walk film
python plates.py
python collect_png.py
python movie.py
python decode.py
echo "Local evidence and film in $A"
