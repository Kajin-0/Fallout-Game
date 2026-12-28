#!/usr/bin/env bash
# Rebuild in scratch, preserving the supplied package and prior projects.
set -euo pipefail
mode=${1:---model}
case "$mode" in --model|--all) ;; *) echo 'Use --model or --all.' >&2; exit 2;; esac
base="$(cd "$(dirname "$0")" && pwd)"
project="$(cd "$base/../.." && pwd)"
export PY="${PY:-python3}" FF="${FF:-ffmpeg}" THREADS="${THREADS:-4}" PYTHONDONTWRITEBYTECODE=1
export BL="${BL:-$HOME/tools/blender-4.3.2-linux-x64/blender}"
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1 NUMEXPR_NUM_THREADS=1
case "$THREADS" in 1|2|3|4) ;; *) echo 'Use one through four threads.' >&2; exit 2;; esac
export VIDEO_THREADS="$(( THREADS > 1 ? THREADS - 1 : 1 ))"
# Inherit the caller's allowed CPU set and choose no more than the budget.
cpus="$("$PY" -c "import os;print(','.join(map(str,sorted(os.sched_getaffinity(0))[:int(os.environ['THREADS'])])))")"
taskset -pc "$cpus" $$ >/dev/null
T="$(mktemp -d "${TMPDIR:-/tmp}/rig04.rebuild.XXXXXXXX")"
echo "Scratch $T"
export TMPDIR="$T"
out="$T/tree/rig/rig04";stud="$T/tree/rig/t51b-motion-study"
mkdir -p "$out/review/checks" "$out/review/stills" "$T/gait"
cd "$project"
cp --parents references/actors/walk-detail.webp \
   rig/rig01/{project.py,score.py,static.json,walk-annotations.json} \
   rig/rig03/{surface.py,surface.cpp,input/Male_t51b_walk_trans.png} \
   rig/t51b-motion-study/{T51b_Motion.blend,T51b_ref.webp,views.json} "$T/tree"
cd "$base"
cp -r *.py *.cpp model data runbl "$out/"
cp review/checks/reopened.json "$out/review/checks/"
cd "$out";chmod u+x runbl
common="$stud/T51b_Motion.blend"
body="$out/review/T51b_Rig04.blend"
pyrun() { nice -n 8 "$PY" "$@"; }
blrun() { local name="$1";shift;echo "$name";./runbl "$@" >"$T/$name.log" 2>&1 || { tail -n 16 "$T/$name.log";exit 1; }; }
blrun geometry "$common" build.py "$T/fixed"
cp data/poses.json "$T/gait/"
blrun held "$T/fixed/stance.blend" held.py "$T/gait"
if [[ "$mode" == --all ]]; then
    blrun reference "$T/gait/held.blend" expose.py "$T/held-native" native E W SE SW NE NW
    blrun keys "$T/gait/held.blend" expose.py "$T/frames" keys E W SE SW NE NW
fi
blrun animate "$T/gait/held.blend" animate.py "$body" "$T/travel.json"
blrun smoke "$body" cold.py "$T/smoke" --rebuilt
echo "Rebuilt model $body"
if [[ "$mode" == --model ]];then exit 0;fi
# Derive the full photographic record with cold measurements and no fitting.
nice -n 8 g++ -O3 -std=c++17 -fPIC -shared ../rig03/surface.cpp -o "$T/fixed/surface.so"
blrun old "$common" studio.py "$T/C/hi" color 3 28
blrun neutral "$T/fixed/stance.blend" studio.py "$T/fixed/hi" color 3 28
blrun clay "$T/fixed/stance.blend" studio.py "$T/fixed/clay" clay 2 18
blrun hero "$T/fixed/stance.blend" studio.py "$T/hero" color 6 88 SE NW
blrun rotation "$T/fixed/stance.blend" revolve.py "$T/turn"
blrun check "$body" verify.py "$T/verify" "$T/fixed" "$T/held-native" "$T/turn"
blrun native "$body" expose.py "$T/reopened" native SE NE E W SW NW
blrun middle "$body" expose.py "$T/frames" middle E W SE SW NE NW
blrun transition "$body" expose.py "$T/passage" travel
blrun stance "$body" studio.py "$T/reopenedC" color 1 18
blrun sweepB "$body" sweep.py review/checks/contactsB.json B .25 33
blrun sweepD "$body" sweep.py review/checks/contactsD.json D .25 169
cp "$T/verify/reopened.json" "$T/travel.json" review/checks/
pyrun score04.py "$T/reopened" review/checks
pyrun diagnostics.py "$T"
pyrun ground.py "$T/verify" review/checks
pyrun measurements.py
pyrun panels.py final review/stills/Six-views.png "$T/C/hi" "$T/fixed/hi" 3
pyrun plates.py "$T"
pyrun studio_floor.py "$T" review/stills
pyrun pixels.py "$T"
pyrun handoff.py "$T"
pyrun keyprint.py "$T"
pyrun review_film.py finish "$T"
pyrun decode.py "$T"
echo "Finished $out/review"
