#!/usr/bin/env bash
# From the extracted source, or from the local checkout next to its delivery.
set -euo pipefail
r=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$r/../.." && pwd)
mode=$1
d=$(realpath "$2")
mkdir -p "$3"
work=$(realpath "$3")
out="$work/result"
if [[ "$out" == "$d" ]]; then echo "Use a different destination from the original delivery" >&2; exit 2; fi
export OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 OMP_NUM_THREADS=1 NUMEXPR_NUM_THREADS=1 UV_THREADPOOL_SIZE=2 PYTHONDONTWRITEBYTECODE=1
export BASE=${BASE:-"$root/prior/02"} OLD=${OLD:-"$root/prior/01"}
cd "$r"
mkdir -p "$out"/{checks,evidence,atlases,ai-pilot} "$work"/{model,numbers}
case "$mode" in
 pages)
    cp "$d/atlases/"{played,source,raw,fit,rig,blue}.png "$out/atlases/"
    node build.cjs "$out"
    cmp "$out/playable.html" "$d/playable.html"
    cmp "$out/comparison.html" "$d/comparison.html"
    ;;
 direct)
    cp input/measure_offsets.py "$work/numbers/"
    python -B "$work/numbers/measure_offsets.py" "$r/input/Male_t51b_walk_trans.png" "$root" > "$out/checks/numeric.txt"
    cmp input/offsets.json "$work/numbers/offsets.json"
    python ../rig01/project.py "$out"
    for script in direct inspect_drift choose plates_marks; do python "$script.py" "$out"; done
    for name in raw fit played source locked; do cmp "$out/atlases/$name.png" "$d/atlases/$name.png"; done
    node build.cjs "$out" --game
    cmp "$out/playable.html" "$d/playable.html"
    ;;
 scene)
    bash blender03.sh "$BASE/character.blend" stage_mesh.py "$work/model"
    bash blender03.sh "$BASE/character.blend" snapshot.py "$work/final" build "$work/model/bind.json" "$r/poses.json" --finish --final
    cp "$work/final/character.blend" "$out/character.blend"
    ;;
 solve)
    bash blender03.sh "$BASE/character.blend" stage_mesh.py "$work/model"
    g++ -O3 -fPIC -shared -std=c++17 surface.cpp -o "$work/model/surface.so"
    python fit03.py "$work/model" "$out"
    python correspondence.py "$work/model" "$out"
    python refine_pose.py "$work/model" "$out" "$work/refine"
    python close_pose.py "$work/model" "$out" "$work/refine" "$work/final"
    ;;
 bake)
    scene=${SCENE:-"$d/character.blend"}
    cp "$scene" "$out/character.blend"
    bash blender03.sh "$scene" snapshot.py "$work/master" bake
    bash blender03.sh "$scene" snapshot.py "$work/bare" bake --bare
    bash blender03.sh "$scene" snapshot.py "$work/audit" audit
    python pack03.py "$work" "$out"
    node build.cjs "$out"
    ;;
 handoff)
    scene=${SCENE:-"$d/character.blend"}
    g++ -O3 -fPIC -shared -std=c++17 surface.cpp -o "$work/model/surface.so"
    bash blender03.sh "$scene" snapshot.py "$work/condition" condition
    python handoff.py "$work/condition" "$work/model/surface.so" "$out"
    ;;
 score)
    cp "$d/atlases/"{raw,fit,played,locked,source,rig,rigBare,blue}.png "$out/atlases/"
    cp "$d/atlases/"{pivots,snapshots}.json "$out/atlases/"
    cp "$d/checks/optical.json" "$out/checks/"
    python score03.py "$out" "$OLD" "$BASE"
    cmp "$out/checks/score.json" "$d/checks/score.json"
    ;;
 *) echo 'Expected pages, direct, scene, solve, bake, handoff or score.' >&2; exit 2 ;;
esac
