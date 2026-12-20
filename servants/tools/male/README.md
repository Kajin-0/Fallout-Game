# Standard Human Male

Run tools from `servants/`. Game integration uses `engine/modules.js`, `engine/male.js`, the generated rectangle table in `engine/frames.js` and the final WebP pages. Raw references, actors, work files and sound remain local.

## Baking

Use Blender 4.4.3, a C++17 compiler and Python with NumPy, SciPy, Pillow and imageio-ffmpeg. The paths below are the environment used for the private pass. For a fresh bake set R to a fresh output tree with local access to the reference inputs (source and pistol directories, reference_map.json and profile_targets.json). O contains the intermediate data. Scripts do not modify the registered actor files.

```bash
export A=$HOME/LastDraw-Local/archive/build-sandboxes
export BL="$A/lastdraw-15-build/blender-4.4.3-linux-x64/blender"
export PY="$A/lastdraw-15-build/env/bin/python"
export PYTHONPATH="$(cat "$A/lastdraw-16/.deps16")"
export PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
export B="$HOME/LastDraw-Local/animation-refs-20261219"
export R4="$HOME/LastDraw-Local/gate-motion-r4.57e5Ubdw"
export W4="$HOME/worktrees/Fallout-Game/gate-motion-r4/servants"
export O="$R/work"
export PYTHONPATH="$PYTHONPATH:$PWD/tools/male"
export F="$R/proof"
mkdir -p "$O" "$F"
mkdir -p "$O/prev" "$R/builds"
tar -xzf "$R4/proof/poses.tar.gz" -C "$O/prev"
cp "$O"/prev/* "$O"/
bash tools/male/extract.sh
g++ -std=c++17 -O3 -fPIC -shared tools/male/plates.cpp -o "$O/plates.so"
"$PY" tools/male/study5.py
export REFRESH="smg10 body"
for skin in Vault Jacket Leather Metal Combat Peasant T51b
do
  "$PY" tools/male/atlas.py "$skin"
  "$PY" tools/male/layers5.py "$skin"
  "$BL" -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P tools/male/editable.py -- "$skin" > "$O/blend-$skin.log"
done
grep -hE "Hand vertex error|Reopened" "$O"/blend-*.log > "$R/proof/reopen.txt"
"$PY" tools/male/sources4.py
"$PY" tools/male/pools.py
"$PY" tools/male/index.py
node tools/build_index.cjs
"$PY" tools/male/review.py
"$PY" tools/male/verify.py
"$PY" tools/male/scale.py
"$PY" tools/male/gallery.py
```

The editable Blender files contain the registered twenty-bone skin, six equipment controls, two corrective hand meshes and 96 actions. Each wrist uses a keyed `curl` value to select one of 19 surface shapes. Sample keys start at frame 1 with a stride of four. The runtime sets cadence and world displacement. Each file includes initially hidden skinned alternatives. Hide the intact costume and show Variant · Entry for Chest keys 3–6, Variant · Chest from key 7, or Variant · Chunk from key 1. Also hide the right hand for Chunk. Debris and lighting are applied in the baker. The floor layer is independent of the actor and cached shadow. Reload verification checks every bone matrix and the deformed vertices of both hands at the sampled keys. The original gameplay actions still use their own registered sheets.

The rig is in metres. Positive X is anatomical right, Y forward and Z up. The camera projects six views in NE, E, SE, SW, W, NW order. Every rectangle carries the displacement from a common origin. The last coordinates measure the projected bore or spear tip and, for the spear, the butt. The runtime uses the same pose to place the effect and the visible weapon. A timed attack commits its rules once at contact. Counts of flashes and rounds are independent.

## Revision 5 evidence

The three long-gun item IDs share a carried mesh, grip and crop table through `maleMotion.family`. The short automatic has its own mesh. Equipped movement stores the most recent displayed stride sample. Arrival places the swinging foot, transfers support and returns to ready over four interruptible 60 ms samples. It leaves the combat clock, movement and inventory rules alone. The non-player civilian has a walk sheet and the full generated takes. Original punch, kick, reaction, gun and interaction banks are available on the six player skins.

Keep the clean R4 worktree at `W4`. The former R1 data remains in `B`. The shipped `axial.json` supplies roll adjustments. To solve them again after posing changes, run `"$PY" tools/male/rollfit.py` after extraction before baking. Blender runs `contact_keys.py` to refine interpolated support between the four-frame samples. Only the original sample times enter the WebP pages. The additional Blender keys are editable.

```bash
skins="Vault Jacket Leather Metal Combat Peasant T51b"
"$PY" tools/male/compare2.py
"$PY" tools/male/overlays.py
"$PY" tools/male/dense.py
"$PY" tools/male/mattes.py
"$PY" tools/male/validation5.py
"$PY" tools/male/proof4.py locked spear
"$PY" tools/male/variant_check.py
"$BL" -b -t 2 --factory-startup --disable-autoexec --python-exit-code 1 -P tools/male/variant_check.py
"$PY" tools/male/audit.py $skins
"$PY" tools/male/audit.py
"$PY" tools/male/diagnostics.py
"$PY" tools/male/anatomy.py
"$PY" tools/male/transitions.py
"$PY" tools/male/surface_check.py
"$BL" -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P tools/male/surface_check.py
"$PY" tools/male/contacts.py $skins
"$BL" -b -t 4 --factory-startup --disable-autoexec --python-exit-code 1 -P tools/male/interkeys.py
"$PY" tools/male/tally.py
```

The surface comparison takes all body and visible equipment vertices on 30 selected poses per rig. Run it first with the bake interpreter to make the reference arrays and then with Blender to check the packed files. The dual quaternion skin uses a running weighted rotation for vertices where twists put two influencing bones in opposite quaternion hemispheres.

The joint diagnostics use the registered wrist's distal axis and adjacent forearm vector. The palm faces inward on each side in the neutral pose. The finger mesh uses local +Y toward the knuckles, +Z toward the index finger and thumb, and opposite palm normals along X. The knee check compares the anterior thigh axis with the measured bend. Throw and fall rolls turn about the solved segment, leaving contacts and lengths unchanged.

The penetration check casts three independent near-axis rays. It counts a sample only when all three have odd parity and records the shortest axial exit. Open surfaces, thin fittings, nested shells and sparse samples limit accuracy. The equipment coverage check uses orthographic depth IDs at 100 pixels per metre. The stance check samples the loaded ankle at the three key times surrounding midstance. In the small presentation the visual gait cycles twice per two hexes, keeping movement speed and logical phase unchanged. The runtime caps the correction at 4.3% of actor height.

## Local verification

Use fresh output filenames under `$R/builds`, named `$edition.html` and `${edition}_Private.html`. The packer accepts a standard path followed by a private path. The private build requires the existing local sound bank.

```bash
edition=Gate_Motion_R5_20261220_01
standard="$R/builds/$edition.html"
private="$R/builds/${edition}_Private.html"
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
  flags=()
  if [[ "$html" != "$PWD/index.html" ]]; then flags+=(--pixels); fi
  node tools/qa_combat5.cjs "$html" "$dir" "${flags[@]}"
done
export FFMPEG=$("$PY" -c 'import imageio_ffmpeg as f; print(f.get_ffmpeg_exe())')
node tools/qa_combat5.cjs "$standard" "$F" --film --pixels
node tools/qa_combat5.cjs "$standard" "$F" --resets
"$PY" tools/male/proof4.py dashboard
"$PY" tools/male/inspection.py
node tools/qa_review.cjs "$R/proof"
"$PY" tools/male/release_check.py "$edition"
```

Open `proof/Review.html` from disk. The gameplay tab shows the ordinary standalone with deterministic encounters. The motion suite separately uses the optional lab for exhaustive plate checks.

## Projection and registration

R5 retains the 22.5° standing camera. Each heading uses the same smooth elevation transition to 28° on the ground. Action metadata and the Blender elevation channel store the projection. The body and attached equipment share one origin. Depth tests in `plates.cpp` build local discharge overlays and projected floor shadows. The shadow, stain, body and lighting all use the same scale. The time of the first confirmed impact starts the irreversible portion of the death, with the earlier intact keys taken from the pending attack wind-up. No additional combat rolls are required.

`study5.py` uses the supplied JSON block in the local brief to reproduce the fixed camera trial. `validation5.py` tests the two stills, west receiver profiles, floor visibility and terminal strips independently of the historical scores. The manual NW picks in `terminal5.txt` omit obscured limbs. Head and belt come from the frozen marks. Estimated hidden heads are excluded from errors. The legacy 564 and 1,002 distances retain their original origins and side labels. For intermediate pose inspection use `pilot5.py floor Chest Chunk check`.

Retain the supplied references, the calibration files, the R4 archive and the private audio bank outside Git. Use the inherited R4 pages and pose archive for selective refresh. For a full rebake omit REFRESH. The local QA scripts use separate Chromium processes for each edition.
