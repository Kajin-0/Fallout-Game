# Stacks nest

The two animals live in the district NPC save ledger. Their home hexes remain in the map so pre-nest saves keep their cell indices. Enter by the western processing exit and approach the discarded tires in the southwest of the Stacks. Stepping next to the nest without sneaking wakes it. The player acts first. A direct attack also wakes the nest on impact. Each animal awards 15 XP once and carries nothing. End combat after withdrawing beyond four local range units from every living rat.

## Rebuild

From `servants/` use Blender 4.4.3, a C++17 compiler and Python with NumPy and Pillow. Only private comparisons need SciPy and FFmpeg. Export `S` for the verified source directory, `F` for a fresh private output directory and `O` for its empty scratch directory. Use `BL`, `PY` and `FF` for executables. Keep the master and scratch paths outside Git.

```sh
set -e
(cd "$S" && sha256sum -c SHA256SUMS)
mkdir -p "$F/master" "$O"
cp "$S"/*.blend "$O/source.blend"
g++ -std=c++17 -O3 -fPIC -shared tools/male/plates.cpp -o "$O/plates.so"
"$BL" --factory-startup -t 4 -b --disable-autoexec "$O/source.blend" --python-exit-code 1 -P "$PWD/tools/rat/bind.py"
"$PY" tools/rat/bake.py
"$PY" tools/rat/review.py
```

The private rig preserves the source mesh and UVs. The 29 bones include a mandible and a ten-segment tail. The armature action uses marked integer exposures in a single timeline. The common orthographic renderer shades the packed albedo using the game's panel lights. Each pose has a separate mesh-derived ground shadow. The terminal pool is its own procedural surface. Only the review script reads reference images.

| Clip | Blender frames | Runtime sampling |
| --- | --- | --- |
| Idle | 1–8 | 245 ms per key |
| Walk | 9–13 | 0.72 source units per cycle, three cycles per 660 ms step at scale 148 |
| Bite | 14–17 | 560 ms, one impact on key 2 at 250 ms |
| Hit | 18–20 | 280 ms for a normal hit |
| Fall | 21–26 | 92 ms per key, last held, pool from 320 ms |

Gameplay advances by elapsed time and step distance. The bite travels towards the adjacent hex and returns while retaining the reserved hex. Timing is inferred. The supplied still strip describes only the terminal pose.

## Offline checks

Set `NODE_PATH` and `CHROME_BIN` for local Playwright. Supply two isolated output paths when packing. The private edition requires the existing local sound banks. `RAT_VIDEO=1` records the run through Chromium.

```sh
node tools/rat/qa.cjs index.html "$O/modular"
node --max-old-space-size=5100 tools/pack_singlefile.cjs "$O/Gate-Rat.html" "$F/Gate-Rat-Private.html"
node tools/rat/qa.cjs "$O/Gate-Rat.html" "$O/silent" silent
node tools/rat/qa.cjs "$F/Gate-Rat-Private.html" "$F/review/play"
```

The first test route starts with the ordinary loadout. Isolated checks after that route set up a controlled bite, wounded save, legacy record, aimed pistol shot, six-direction frame sampling, collision and nest detection.
