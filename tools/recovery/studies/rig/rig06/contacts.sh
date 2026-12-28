#!/usr/bin/env bash
set -euo pipefail
: "${TMPDIR:?Set TMPDIR to study scratch}"
out="${RIG06_REVIEW:-$PWD/review}"
f="$out/Last_Draw_Rig06.blend"
dst="$out/measurements/contacts"
./runbl "$f" sweep.py "$dst/hits-21.json" 21 .5 33
./runbl "$f" sweep.py "$dst/hits-22.json" 22 .5 169
python interference.py "$TMPDIR/verified" data/walk-fit.json "$dst/pairs.json" .125
python occupancy.py "$TMPDIR/verified" "$dst/stock.json"
