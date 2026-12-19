# Standard Human Male

Run tools from `servants/`. The installed game only needs `engine/male.js`, the generated rectangle table in `engine/frames.js` and the final WebP pages. Raw references, actors, work files and sound remain local.

## Baking

Use Blender 4.4.3, a C++17 compiler and Python with NumPy, SciPy, Pillow and imageio-ffmpeg. The paths below are the environment used for the private pass. For a fresh bake set R to a fresh output tree with local access to the three reference inputs (source directory, reference_map.json and profile_targets.json). O contains the intermediate data. Scripts do not modify the registered actor files.

```bash
export A=/home/User/LastDraw-Local/archive/build-sandboxes
export BL="$A/lastdraw-15-build/blender-4.4.3-linux-x64/blender"
export PY="$A/lastdraw-15-build/env/bin/python"
export PYTHONPATH="$(cat "$A/lastdraw-16/.deps16")"
export PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
export O="$R/work"
mkdir -p "$O" "$R/proof"
bash tools/male/extract.sh
g++ -std=c++17 -ffast-math -O3 -march=native -fPIC -shared tools/male/plates.cpp -o "$O/plates.so"
for skin in Vault Jacket Leather Metal Combat Peasant T51b
do
  "$PY" tools/male/atlas.py "$skin"
  "$BL" -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P tools/male/editable.py -- "$skin"
done
"$PY" tools/male/index.py
node tools/build_index.cjs
"$PY" tools/male/review.py
"$PY" tools/male/verify.py
"$PY" tools/male/scale.py
"$PY" tools/male/gallery.py
```

The editable Blender files contain the registered twenty-bone skin, five equipment controls and one action per clip. Sample keys start at frame 1 with a stride of four. The runtime sets cadence and world displacement. The baker applies finger curls, the terminal sleeve mask, debris and lighting separately. The original gameplay actions still use their own registered sheets.

The rig is in metres. Positive X is anatomical right, Y forward and Z up. The camera projects six views in NE, E, SE, SW, W, NW order. Every rectangle carries the displacement from a common origin. The last coordinates measure the projected bore or spear tip and, for the spear, the butt. The runtime uses the same pose to place the effect and the visible weapon. A timed attack commits its rules once at contact. Counts of flashes and rounds are independent.

## Local verification

Use fresh output filenames outside Git. The packer accepts a standard path followed by a private path. The private build requires the existing local sound bank.

```bash
node --max-old-space-size=10000 tools/pack_singlefile.cjs "$standard" "$private"
export NODE_PATH="$HOME/repos/foundry/node_modules"
export CHROME_BIN="$HOME/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell"
for html in "$PWD/index.html" "$standard" "$private"
do
  dir="$R/proof/$(basename "$html")"
  GATE_PROOF="$dir/act" node tools/qa_servants.cjs "$html"
  node tools/qa_items.cjs "$html"
  node tools/qa_motion.cjs "$html" "$dir"
done
```

For the gated review scene, open the local file with `?motionLab=1` appended. From the idle outdoor scene, run `GateMotionLab.play('Climb','Vault',0)` in the developer console. Row zero is NE and row one is E. `Forward` and `Back` run their complete recoveries. `Chest`, `Chunk` and `Pool` hold their terminal poses until `GateMotionLab.stop()`. Use `GateMotionLab.sample()` to inspect the live key. The Annex has no traversed ladder, and the current human combatant has no recoverable knockdown or special death event. These sequences remain opt-in. Poison and ordinary defeat use the existing combat logic.
