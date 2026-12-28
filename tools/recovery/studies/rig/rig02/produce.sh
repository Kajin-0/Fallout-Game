#!/usr/bin/env bash
# Production entry. Each strip has an atomic completion file. A successful
# stage updates the on-disk library and is also usable in an offline preview.
set -eo pipefail
: "${PY:=python3}"
: "${BLENDER:=$HOME/tools/blender-4.3.2-linux-x64/blender}"
set -u
here=$(cd "$(dirname "$0")" && pwd)
cd "$here"
work=$1; delivery=$2; shift 2
mkdir -p "$work/plans" "$delivery/checks/production" "$delivery/atlases"
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1
cfg="$here/config.json"
if [[ -e "$work/config.json" ]];then cmp "$cfg" "$work/config.json";else cp "$cfg" "$work/config.json";fi
"$PY" library.py "$work/plans" 14
if (($#==0));then set -- yard base profile turn148 start148 turn214 start214 turn96 start96 recover;fi
for group in "$@"; do
  log="$delivery/checks/production/$group.log"
  echo "STAGE $group $(date -u +%FT%TZ)" |tee "$log"
  timeout -k 15 "${LIMIT:-3000}" /usr/bin/time -f 'ELAPSED %e USER %U SYS %S RSS_KIB %M' nice -n 8 "$BLENDER" -b --factory-startup -noaudio --disable-autoexec -t "${THREADS:-4}" --python-exit-code 2 -P render.py -- "$work" production "$cfg" "$work/plans/$group.json" 2>&1 |
       awk '!/^Fra:/ && !/^Saved:/ && !/^Time:/ && !/^ *$/ {print; fflush()}' >>"$log" || { tail -18 "$log";exit 1; }
  tail -5 "$log"
  # One packer thread between stages. Verify alpha and masked PSNR on decode.
  timeout 260 nice -n 8 "$PY" pack.py "$work" "$delivery" |tee -a "$log" |tail -2
  echo "PACKED $(date -u +%FT%TZ)" |tee -a "$log"
done
