#!/usr/bin/env bash
# Rebuild only the selected fit in fresh directories from a local source checkout.
set -euo pipefail
: "${PY:?Set PY to the isolated Python interpreter}"
: "${BLENDER:?Set BLENDER to the Blender 4.3.2 binary}"
out=$(realpath -m -- "${1:?Provide a new output directory}")
work=$(realpath -m -- "${2:?Provide a new scratch directory}")
if [[ "$out" == "$work" || -e "$out" || -e "$work" ]]; then
    echo 'Use two new, separate directories.' >&2
    exit 2
fi
mkdir -p "$out"/{evidence,checks,fit/3} "$work"
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 NUMEXPR_NUM_THREADS=1 MKL_NUM_THREADS=1 BLIS_NUM_THREADS=1
unset POSES LOOKS DIRECTIONS SAMPLES PERCENT
cp fit.json "$out/fit/3/fit.json"
run_bounded() {
    local seconds=$1
    shift
    timeout -k 10 "$seconds" taskset -c "${CPUS:-0-3}" nice -n 5 "$@"
}
blender=("$BLENDER" -t 4 -b --factory-startup -noaudio --disable-autoexec)
run_bounded 60 "$PY" project.py "$out"
run_bounded 60 node timing.cjs "$out/checks/clock.json"
run_bounded 60 node measure.cjs "$out/checks/baseline.json"
run_bounded 90 "$PY" bundle.py "$out" --baseline
run_bounded 120 "$PY" browser.py "$out" --baseline
run_bounded 240 "${blender[@]}" --python-exit-code 2 -P render.py -- "$work" mask fit.json > "$work/mask.log" 2>&1
run_bounded 60 "$PY" score.py "$out" "$work" 3
run_bounded 60 "$PY" overlays.py "$out" "$work" 3
run_bounded 1200 env SAMPLES=96 PERCENT=200 "${blender[@]}" --python-exit-code 2 -P render.py -- "$work" final fit.json > "$work/final.log" 2>&1
run_bounded 150 "${blender[@]}" "$work/character.blend" --python-exit-code 2 -P audit_scene.py -- "$work" > "$work/audit.log" 2>&1
run_bounded 90 "$PY" export.py "$out" "$work"
run_bounded 30 node measure.cjs "$out/checks/routes.json" "$work/points.json" route
run_bounded 30 node measure.cjs "$out/checks/straight.json" "$work/points.json" straight
run_bounded 60 "$PY" sampling.py "$work" "$out"
cp "$out/checks/sampling.json" "$work/sampling.json"
run_bounded 240 "${blender[@]}" "$out/character.blend" --python-exit-code 2 -P cadence.py -- "$work" > "$work/cadence.log" 2>&1
run_bounded 90 "$PY" bundle.py "$out"
run_bounded 120 "$PY" browser.py "$out"
run_bounded 150 "$PY" review.py "$out" "$work"
run_bounded 45 "$PY" -c 'from overlays import overlay,Path,sys;overlay(Path(sys.argv[1]),Path(sys.argv[2]),"final")' "$work" "$out/evidence"
run_bounded 780 "$PY" film.py "$out" "$work"
run_bounded 210 "$PY" verify.py "$out"
run_bounded 60 "$PY" metrics.py "$out"
