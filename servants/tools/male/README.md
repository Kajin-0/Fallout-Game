# Standard Human Male

Run tools from `servants/`. Game integration uses `engine/modules.js`, `engine/male.js`, the generated rectangle table in `engine/frames.js` and the final WebP pages. Raw references, actors, work files and sound remain local.

## Baking

Use Blender 4.4.3, a C++17 compiler and Python with NumPy, SciPy, Pillow and imageio-ffmpeg. The paths below are the environment used for the private pass. For a fresh bake set R to a fresh output tree with local access to the three reference inputs (source directory, reference_map.json and profile_targets.json). O contains the intermediate data. Scripts do not modify the registered actor files.

```bash
export A=$HOME/LastDraw-Local/archive/build-sandboxes
export BL="$A/lastdraw-15-build/blender-4.4.3-linux-x64/blender"
export PY="$A/lastdraw-15-build/env/bin/python"
export PYTHONPATH="$(cat "$A/lastdraw-16/.deps16")"
export PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
export B="$HOME/LastDraw-Local/animation-refs-20261219"
export O="$R/work"
mkdir -p "$O" "$R/proof"
bash tools/male/extract.sh
g++ -std=c++17 -O3 -fPIC -shared tools/male/plates.cpp -o "$O/plates.so"
for skin in Vault Jacket Leather Metal Combat Peasant T51b
do
  "$PY" tools/male/atlas.py "$skin"
  "$BL" -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P tools/male/editable.py -- "$skin" > "$O/blend-$skin.log"
done
grep -hE "Hand vertex error|Reopened" "$O"/blend-*.log > "$R/proof/reopen.txt"
"$PY" tools/male/index.py
node tools/build_index.cjs
"$PY" tools/male/review.py
"$PY" tools/male/verify.py
"$PY" tools/male/scale.py
"$PY" tools/male/gallery.py
```

The editable Blender files contain the registered twenty-bone skin, eight equipment controls, two corrective hand meshes and 62 actions. Each wrist uses a keyed `curl` value to select one of 19 surface shapes. Sample keys start at frame 1 with a stride of four. The runtime sets cadence and world displacement. The baker applies the terminal sleeve mask, debris and lighting separately. Reload verification checks every bone matrix and the deformed vertices of both hands at the sampled keys. The original gameplay actions still use their own registered sheets.

The rig is in metres. Positive X is anatomical right, Y forward and Z up. The camera projects six views in NE, E, SE, SW, W, NW order. Every rectangle carries the displacement from a common origin. The last coordinates measure the projected bore or spear tip and, for the spear, the butt. The runtime uses the same pose to place the effect and the visible weapon. A timed attack commits its rules once at contact. Counts of flashes and rounds are independent.

## Revision 2 evidence

For the comparison pass, put the baseline `art/human/*.webp` under `$O/old` and its `tools/male` under `$O/r1` before baking. The R1 editable matrices and source sheets remain in `$B`. All film and comparison outputs go to `$R/proof`. Use a fresh directory for each revision.

```bash
skins="Vault Jacket Leather Metal Combat Peasant T51b"
"$PY" tools/male/compare2.py
"$PY" tools/male/diagnostics.py
"$PY" tools/male/anatomy.py
"$PY" tools/male/transitions.py
"$PY" tools/male/surface_check.py
"$BL" -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P tools/male/surface_check.py
"$PY" tools/male/contacts.py $skins
"$PY" tools/male/legacy_check.py $skins
"$PY" tools/male/tally.py
```

The surface comparison takes all body and visible equipment vertices on 27 selected poses per rig. Run it first with the bake interpreter to make the reference arrays and then with Blender to check the packed files. The dual quaternion skin uses a running weighted rotation for vertices where twists put two influencing bones in opposite quaternion hemispheres.

The joint diagnostics use the registered wrist's distal axis and adjacent forearm vector. The palm faces inward on each side in the neutral pose. The finger mesh uses local +Y toward the knuckles, +Z toward the index finger and thumb, and opposite palm normals along X. The knee check compares the anterior thigh axis with the measured bend. Throw and fall rolls turn about the solved segment, leaving contacts and lengths unchanged.

The penetration check casts three independent near-axis rays. It counts a sample only when all three have odd parity and records the shortest axial exit. Open surfaces, thin fittings, nested shells and sparse samples limit accuracy. The equipment coverage check uses orthographic depth IDs at 100 pixels per metre. The stance check samples the loaded ankle at the three key times surrounding midstance. In the small presentation the visual gait cycles twice per two hexes, keeping movement speed and logical phase unchanged. The runtime caps the correction at 2.8% of actor height.

## Local verification

Use fresh output filenames under `$R/builds`, named `$edition.html` and `${edition}_Private.html`. The packer accepts a standard path followed by a private path. The private build requires the existing local sound bank.

```bash
node --max-old-space-size=10000 tools/pack_singlefile.cjs "$standard" "$private"
export NODE_PATH="$HOME/repos/foundry/node_modules"
export CHROME_BIN="$HOME/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell"
for html in "$PWD/index.html" "$standard" "$private"
do
  case "$html" in
    "$standard") dir="$R/proof/standard" ;;
    "$private") dir="$R/proof/private" ;;
    *) dir="$R/proof/modular" ;;
  esac
  mkdir -p "$dir"
  GATE_PROOF="$dir/act" node tools/qa_servants.cjs "$html" > "$dir/act.log"
  node tools/qa_items.cjs "$html" > "$dir/items.log"
  node tools/qa_motion.cjs "$html" "$dir" > "$dir/motion.log"
done
export FFMPEG=$("$PY" -c 'import imageio_ffmpeg as f; print(f.get_ffmpeg_exe())')
node tools/qa_playback.cjs "$PWD/index.html" "$R/proof"
"$PY" tools/male/release_check.py "$edition"
```

For the gated review scene, open the local file with `?motionLab=1` appended. From the idle outdoor scene, run `GateMotionLab.play('Climb','Vault',0)` in the developer console. Row zero is NE and row one is E. `Forward` and `Back` run their complete recoveries. `Chest`, `Chunk` and `Pool` hold their terminal poses until `GateMotionLab.stop()`. Use `GateMotionLab.sample()` to inspect the live key. The Annex has no traversed ladder, and the current human combatant has no recoverable knockdown or special death event. These sequences remain opt-in. Poison and ordinary defeat use the existing combat logic.
