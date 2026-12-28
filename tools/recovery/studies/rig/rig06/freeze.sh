#!/usr/bin/env bash
# Bake one frozen cut and one chosen walk. Only in the Rig 06 review tree.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here"
: "${TMPDIR:?Set TMPDIR to the study scratch first}"
out="${RIG06_REVIEW:-$here/review}"
shape=$1
file="$out/Last_Draw_Rig06.blend"
evidence="$out/measurements"
mkdir -p "$evidence/contacts"
./runbl ../rig05/review/Last_Draw_Rig05.blend machine.py "$shape" "$file" "$evidence/actions.json" "$TMPDIR/saved"
./runbl "$file" verify.py "$TMPDIR/verified" "$TMPDIR/saved" "$evidence/reopened.json"
cp "$shape"/{suit,human}.json "$TMPDIR/verified/"
python ground.py "$TMPDIR/verified" "$evidence/floor"
