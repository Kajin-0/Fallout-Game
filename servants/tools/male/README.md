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
export R5="$HOME/LastDraw-Local/gate-motion-r5.880MHgb2"
export R6="$HOME/LastDraw-Local/gate-motion-r6.Di0Cv1aK"
export W6="$HOME/worktrees/Fallout-Game/gate-motion-r6/servants"
export O="$R/work"
export PYTHONPATH="$PYTHONPATH:$PWD/tools/male"
export F="$R/proof"
mkdir -p "$O" "$F"
mkdir -p "$O/prev" "$R/builds"
tar -xzf "$R6/proof/poses.tar.gz" -C "$O/prev"
cp "$O"/prev/* "$O"/
bash tools/male/extract.sh
g++ -std=c++17 -O3 -fPIC -shared tools/male/plates.cpp -o "$O/plates.so"
"$PY" tools/male/study5.py
export REFRESH="huntingRifle body"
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

The editable Blender files contain the registered twenty-bone skin, six equipment controls, two corrective hand meshes and 96 actions. Each wrist uses a keyed `curl` value to select one of 25 surface shapes. Rifle idle instead blends the right-hand shapes with individual `flex_` channels. The left wrist anchors the rifle during this action. Sample keys start at frame 1 with a stride of four. The runtime sets cadence and world displacement. Each file includes initially hidden skinned alternatives. Hide the intact costume and show Variant · Entry for Chest keys 3–6, Variant · Chest from key 7, or Variant · Chunk from key 1. Also hide the right hand for Chunk. Debris and lighting are applied in the baker. The floor layer is independent of the actor and cached shadow. Reload verification checks every bone matrix and the deformed vertices of both hands at the sampled keys. The original gameplay actions still use their own registered sheets.

The rig is in metres. Positive X is anatomical right, Y forward and Z up. The camera projects six views in NE, E, SE, SW, W, NW order. Every rectangle carries the displacement from a common origin. The last coordinates measure the projected bore or spear tip and, for the spear, the butt. The runtime uses the same pose to place the effect and the visible weapon. A timed attack commits its rules once at contact. Counts of flashes and rounds are independent.

## Revision 7 evidence

The three long-gun item IDs share a carried mesh, grip and crop table through `maleMotion.family`. The short automatic has its own mesh. Equipped movement stores the most recent displayed stride sample. Arrival places the swinging foot, transfers support and returns to ready over four interruptible 60 ms samples. It leaves the combat clock, movement and inventory rules alone. The non-player civilian has a walk sheet and the full generated takes. Original punch, kick, reaction, gun and interaction banks are available on the six player skins.

Keep the clean R6 worktree at `W6`. The former R1 data remains in `B`. The shipped `axial.json` supplies roll adjustments. To solve them again after posing changes, run `"$PY" tools/male/rollfit.py` after extraction before baking. Blender runs `contact_keys.py` to refine interpolated support between the four-frame samples. Only the original sample times enter the WebP pages. The additional Blender keys are editable.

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
"$PY" tools/male/evidence6.py
"$PY" tools/male/metrics7.py
"$PY" tools/male/detail7.py
(cd "$O" && tar --owner=0 --group=0 --numeric-owner -czf "$F/poses.tar.gz" *-keys.npz *-motion.json *-table.json *-metrics.json *-layers.json)
```

The surface comparison takes all body and visible equipment vertices on 30 selected poses per rig. Run it first with the bake interpreter to make the reference arrays and then with Blender to check the packed files. The dual quaternion skin uses a running weighted rotation for vertices where twists put two influencing bones in opposite quaternion hemispheres.

The joint diagnostics use the registered wrist's distal axis and adjacent forearm vector. The palm faces inward on each side in the neutral pose. The finger mesh uses local +Y toward the knuckles, +Z toward the index finger and thumb, and opposite palm normals along X. The knee check compares the anterior thigh axis with the measured bend. Throw and fall rolls turn about the solved segment, leaving contacts and lengths unchanged.

The penetration check casts three independent near-axis rays. It counts a sample only when all three have odd parity and records the shortest axial exit. Open surfaces, thin fittings, nested shells and sparse samples limit accuracy. The equipment coverage check uses orthographic depth IDs at 100 pixels per metre. The stance check samples the loaded ankle at the three key times surrounding midstance. In the small presentation the visual gait cycles twice per two hexes, keeping movement speed and logical phase unchanged. The runtime caps the correction at 4.3% of actor height.

## Local verification

Use fresh output filenames under `$R/builds`, named `$edition.html` and `${edition}_Private.html`. The packer accepts a standard path followed by a private path. The private build requires the existing local sound bank.

```bash
edition=Gate_Motion_R7_20261220_01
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
  if [[ "$html" != "$standard" ]]; then node tools/qa_rifle6.cjs "$html" "$dir"; fi
  node tools/qa_combat5.cjs "$html" "$dir" "${flags[@]}"
  node tools/qa_combat5.cjs "$html" "$dir" --resets
done
export FFMPEG=$("$PY" -c 'import imageio_ffmpeg as f; print(f.get_ffmpeg_exe())')
node tools/qa_rifle6.cjs "$standard" "$F/standard" --film
node tools/qa_combat5.cjs "$standard" "$F" --film --pixels
cp "$F/standard/resets.json" "$F/resets.json"
"$PY" tools/male/proof4.py dashboard
"$PY" tools/male/inspection.py
"$PY" tools/male/played7.py
node tools/qa_review.cjs "$R/proof"
"$PY" tools/male/release_check.py "$edition"
```

Open `proof/Review.html` from disk. The gameplay tab shows the ordinary standalone with deterministic encounters. The motion suite separately uses the optional lab for exhaustive plate checks.

To replay the two normal-game tests without rebaking, point R at the delivered directory. Extract the pose archive into an empty O for the pixel probes. Give the tests an empty evidence directory. The combat harness scripts the encounter, attack selection, clock and rolls. The rifle harness equips a gun and walks one hex or fires at a durable opponent. Both record normal game draws with the lab disabled. A 16 fps capture includes walk and stop, all 15 idle samples and the return to the sustained key. Reduced motion is exercised in a new browser context.

## Projection and registration

R7 retains the 22.5° standing camera. Each heading uses the same smooth elevation transition to 28° on the ground. Action metadata and the Blender elevation channel store the projection. The body and attached equipment share one origin. Depth tests in `plates.cpp` build local discharge overlays and projected floor shadows. The shadow, stain, body and lighting all use the same scale. The time of the first confirmed impact starts the irreversible portion of the death, with the earlier intact keys taken from the pending attack wind-up. No additional combat rolls are required.

`study5.py` uses the supplied JSON block in the R5 brief to reproduce the fixed camera trial. `validation5.py` tests the two stills, west receiver profiles, floor visibility and terminal strips independently of the historical scores. The manual NW picks in `terminal5.txt` omit obscured limbs. Head and belt come from the frozen marks. Estimated hidden heads are excluded from errors. The legacy 564 and 1,002 distances retain their original origins and side labels. For intermediate pose inspection use `pilot5.py floor Chest Chunk check`.

Retain the supplied references, the calibration files, the R6 archive and the private audio bank outside Git. Use the inherited R6 pages and pose archive for selective refresh. For a full rebake omit REFRESH. The local QA scripts use separate Chromium processes for each edition.

## Reading the measurements

The first and last idle samples retain the ready and equip pose. In between, the left glove carries the fore-end and the right glove follows a separate receiver path. The hand and elbow readings in `idle6.txt` use source-cell pixels. Omitted joints are hidden or ambiguous. `idle-marks.csv` compares the same palm centres and elbow pivots for both versions. The original head-relative grip tracks follow the named grip target. Since the right hand releases, `trigger.csv` and `rigid-trigger.json` also use the rigid gun pivot on every idle key. Identity and view are held fixed.

All distance tables use percent of 1.72 m standing height unless stated otherwise. Floor spans use projected centimetres. `leg-angles.csv` uses directed screen angles with positive Y down, skips projections shorter than 4 cm and reports absolute errors wrapped to 180°. Foreshortening and ambiguous heel and toe labels can cause large errors. `support-mm.csv` uses minimum evaluated vertex height grouped by dominant influence, a 16 cm neighbourhood at knees and the complete corrective hand at each palm. Distances to the weapon in `clearance.json` are sampled penetration estimates.

The terminal strip has two historical registrations. The old pool grid used a floor origin independent of the actor. On the 127.5 px/m comparison grid the fixed translation from that origin to the frozen actor origin is (+4, −38) for Chest and (−6, −32) for Chunk. `deposits.json` evaluates both revisions on both grids and records visible regions with alpha above 104 after removing opaque actor pixels. Component counts exclude islands below five pixels. Centroids and bounds use the actor pivot. `stain-edges.png` shows supplied pixels in orange, model in cyan and overlap in ivory. All six ordinary prone views are observed. The terminal camera is NW only. The other five views use the same 3D action and deposited floor mask. The lethal back stain is inferred.

## R7 validation

`landing7.json` uses metres relative to the moving pelvis for the ankle and knee pole, then XYZ degrees for the shoe. Rows start at Chest 10 and Chunk 12. Both sides use the same joint limits. The strip registration and the pose are independent of heading. Solve the whole limb before adjusting a shoe. The final supine and prone samples are also the common landing and rise boundaries.

`boots7.py` records separate pad, toe box, shaft and estimated sole exposure in the original stills. `boot-picks.png` shows right in gold and left in cyan. White rings indicate shaft and, for models, the ankle and lowest contact. The stills use the same fixed registration as the mask fit. `boot-surface.csv` gives image pixels, heel depth toward the camera in cm, projected sole normal, signed facing cosine, outsole-to-boot hull area ratio and the mean support-line error over 16 directions. The fraction is an estimate that ignores occluding objects. `leg-space.csv` uses projected calf midpoints less a common 21 px width. Neither exposed area nor an occluded toe determines the facing angle.

`leg-signed.csv` and `validated-legs.json` use the evaluated pad and toe clusters for both models. All original measurements remain in `leg-angles.csv`. Exclude short projected shins below 26 still pixels or 16 projected cm in the terminal strips. Exclude directed toes in the prone SE and SW stills, on the initial NW standing beats and on terminal vectors below 13 projected cm. The toe is hidden behind the cuff in early NW. The weighted score reduces short projections further. `loaded-boots.json` tracks horizontal travel of the same three or more boot vertices within 8 mm of the ground on successive Blender samples. It includes intentional slides during a fall and foot repositioning before a rise. The NW trajectories include the shadow centre and projected centre and bounds of the weighted rim vertices. These include occluded geometry. The original edge picks remain separate.

`skin-palm.csv` uses the mean vertices of the distal palm rings. The historic wrist-ray proxy remains separate. `finger-local.csv` records six regions in the rigid rifle frame, with closest distances to a sampled surface, independent of the moving hand label. `idle-interkeys.csv` measures evaluated Blender vertices and face centroids against the gun for all 57 samples on every rig. `detail.mp4` uses the same frame numbers as the comparison, with matched source-centred crops for idle, both terminal strips and both holds. Switch between the comparison and contact detail to retain the current frame.

## R8 Vault art

Start with the frozen R7 pose archive in both `$O/prev` and `$O`, the ground tables in `$O` and the six calibrated foot origins in `$R/proof/anchors.json`. Point `$W7` at the prior modular game. Keep all private files outside the worktree. The review package includes a local `rebuild.sh` with the complete command sequence for an isolated rebake.

1. Compile `plates.cpp` as a C++17 shared library and run `extract.py` from Blender on the original Vault action scene. `sculpt8.py` adds a bind-space delta after the existing hand preparation. `surface8.py` writes the 4096² albedo, material and relief maps in the original UVs. Repaint in this space. The CPU baker uses these maps directly.
2. Inspect `sample8.py` before packing. Run `atlas.py Vault`, `layers5.py Vault` and `classic8.py`, then `editable.py` in Blender. The named poses are at 191.25 px/m. Pivots scale with their rectangles. Gameplay sockets and the ground pass stay at 127.5 px/m. The actor draw divides by 1.5 and attached light plates carry their own ratios. Numeric poses use the legacy layout and normalized cell coordinates. Male jumpsuit NPCs share the refined Vault bank with fixed NPC head assignments. No second jumpsuit bank is shipped.
3. Rebuild `index.py`, the modular shell and both standalones. Use `fit8.py final`, `metrics8.py`, `compare8.py` and `reel8.py` on the decoded cells. Neutral measurements use the fixed row origins at 180 px/m. In `idle.csv` the supplemental silhouette includes the weapon, with independent support alignment for the moving keys. The two inferred keys have no target.
4. Run `hand8.py`, `CHECK=pistol` with `contacts.py Vault` and `audit8.py`. Run the motion, inventory, Act I, combat, reset, rifle and `qa_art8.cjs` tests for each edition. Use `--film` with the private gameplay check. `release8.py` takes the standalone base name and verifies the embedded bytes, logs, animation traces, samples, media and checksums before scratch cleanup.

## R9 Vault pistol and sleeve

Use the R9 review’s `rebuild.sh` for the offline command sequence. Start from the R8 pose archive and calibrations, with `W8` pointing to its modular game. Use a fresh output tree for each rebuild.

- `wipe9.py` isolates the left sleeve by surface distance, solves the shoulder weights and transports the forearm through the reach. Its differential correction acts on keys 1–9 only. `bind9.py` converts the result to nine pre-skin offsets, driven in `editable.py` alongside the hand shapes. The first and last keys share a pose.
- Build the maps with `surface8.py` and inspect `sample8.py`. Run `batch9.py` for banks 0 through 3 and then `join`, followed by the layers and numeric banks. Keep the previous pose files in `$O/prev` for comparison. Browser timing and draw scale stay unchanged.
- For each editable scene use `read9.py` to sample the actual sleeve, hand and rig in Blender at one frame per quarter key. Compile `diagnostic9.cpp` as `$O/diagnostic.so`. Run `probe9.py R8`, `probe9.py R9` and `probe9.py` without arguments, then `quarters9.py` and `arm9.py`. The manually estimated arm marks and color masks have uncertainty at occlusions. Zero mark pairs indicate hidden points.
- `metrics9.py` compares the decoded neutral figures on the fixed R8 grid. `audit9.py` checks joints, support, sockets and the unchanged art. `qa_art9.cjs` records active game draw rectangles with the lab disabled. Use `--film` on the private build and run `film9.py` after capture. `release9.py` checks the three sets of traces, both standalone files, the pose archive, evaluated diagnostics and all four movie lengths.
