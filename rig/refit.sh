#!/bin/sh
# From the repository root after creating the illustrated exposures.
# The output folder must contain all 228 original numbered frames.
set -eu
cd "$(dirname "$0")/.."
: "${OUTPUT:=rig/paint}"
export OUTPUT
test -s "$OUTPUT/0077.png" && test -s "$OUTPUT/0228.png" || {
  echo "Run rig/illustrate.cjs first to prepare the idle and painted poses." >&2
  exit 1
}
# Leave the original masked portrait at frame 77 untouched.
for frames in 78,79,80,81,82,83,84,85,112 115,116,117,118,119,120,121,122,123,150 86,87,88,89,90,91,92,93,94,95 124,125,126,127,128,129,130,131,132,133
do
  FRAMES="$frames" CHECK=1 SAMPLES=16 blender -b rig/Courier.blend -t 6 --python-exit-code 1 -P rig/projection.py
done
node rig/profile/render.cjs "$OUTPUT"
node rig/profile/verify.cjs "$OUTPUT"
node rig/profile/combat.cjs "$OUTPUT"
node rig/profile/check-combat.cjs "$OUTPUT"
node rig/rear/walk.cjs
node rig/rear/combat.cjs
