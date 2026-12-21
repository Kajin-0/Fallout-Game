# Standard male appearances

The modular game and the single-file packer use the same four transparent WebP banks and `engine/identity-data.js`. The empty ID preserves the original actor. Set an eligible actor's optional `appearance` to `A`, `B`, `C` or `D`. Keep the underlying outfit ID. The Peasant bank covers its standing and walking NPC cells. Gate and Field Post clerks share the current Vault bank with fixed C and B appearances. Their world and dialogue appearances are independent of the selected player. The player selector is under Character → Style. The character sheet commits the preview on Done.

The game indexes each cell by outfit, pose and direction. The stored values are alternating head view and mask offset. Each offset points to three little-endian unsigned 16-bit values (pivot x/y in sixteenths of a pixel and scale in 1/800 units), then three counted lists of horizontal spans (x, y, width). They remove the original head, protect nearer geometry, and adjust visible skin. Combat retains its helmet and T51b bypasses the layer. The shared front mask approximates the head depth at its pivot. Cache entries include actor appearance. Current Chromium with native deflate streaming is required for this pipeline.

## Local regeneration

The private source models, action exports and builds stay outside the checkout. Use a fresh private production directory `Q` with the supplied original, `profile_targets.json` and `surfaces` from the R9 production set. Export `W` for this checkout, `A` for the action archive, `R9` and `R10` for their production roots, `BL` for Blender 4.4 and `PY` for Python with NumPy, SciPy and Pillow. Run from `servants`. The mask join reads only intermediate files created in this run.

```bash
set -eu
export O="$Q/tmp" F="$Q/review" R="$Q" M="$W/servants/tools/male"
export I="$M/identity" OPENBLAS_NUM_THREADS=1
export PYTHONPATH="$I:$M:${PYTHONPATH:-}"
mkdir -p "$O" "$F"
sample_blend() {
  "$BL" -b --disable-autoexec -t 2 "$1" --python-exit-code 1 -P "$I/$2.py" -- "${@:3}"
}
sample_blend "$Q/Base_Head_A.blend" source
bash tools/male/extract.sh
tar -xzf "$R9/proof/poses.tar.gz" -C "$O"
sample_blend "$R10/actors/Vault.blend" legacy Vault
for k in Jacket Leather Metal Combat; do
  sample_blend "$A/lastdraw-20/actions/Actions20_$k.blend" legacy "$k"
done
sample_blend "$A/lastdraw-19/rigs/Rig19_Peasant.blend" legacy Peasant
g++ -std=c++17 -O3 -march=native -ffast-math -shared -fPIC "$I/portrait.cpp" -o "$O/portrait.so"
"$PY" "$I/sculpts.py" skin
cp "$O/face1.jpg" "$F/clay.jpg"
"$PY" "$I/grooms.py" fine
"$PY" "$I/registry.py"
for i in 0 1 2 3; do "$PY" "$I/bank.py" "$i"; done
for k in Vault Jacket Leather Metal Peasant Combat; do "$PY" "$I/masks.py" "$k"; done
"$PY" "$I/masks.py" join
"$PY" "$I/transfer.py"
sample_blend "$R10/actors/Vault.blend" master
sample_blend "$F/cast.blend" reopen render
node tools/build_index.cjs
node tools/qa_identity.cjs "$PWD/index.html" "$O/qa"
node tools/identity_proof.cjs "$PWD/index.html" "$F"
node tools/identity_film.cjs "$PWD/index.html" "$F"
```

## Comparing the fitted geometry

With the above dependencies set and the same source extraction, load the previous sculpt from Git into the private scratch directory. Use the comparison script to measure both sets at the same indexed vertices.

```bash
git show 8f153cf:servants/tools/male/identity/sculpts.py > "$O/previous.py"
PYTHONPATH="$O:$PYTHONPATH" "$PY" -c 'from previous import make, O, np; np.save(O/"r12.npy",[make(i)[0] for i in range(4)])'
"$PY" "$I/profiles.py" "$O/r12.npy"
```

The clay sheet uses A–D from left to right. The comparison sheet uses previous A, previous C, current A and current C. Each row shares its camera, scale, lighting and neutral surface. Distances in `proportions.json` use cheek width as the denominator. Midface height runs from the orbital midpoint to the base of the nose. These mesh landmarks describe proportional changes within the same topology.

## Review tools

Set `CHROME_BIN` and `FFMPEG` when using non-default local binaries. For an offline review, supply both absolute private output paths to `tools/pack_singlefile.cjs`, then pass each output and a separate results directory to `qa_identity.cjs` with `--quick`. Keep all review output outside Git.

In the packed file, Scene → Custom Properties → Identity selects 0 for the original or 1–4 for A–D. Groom and Beard control separate geometry. The editable neck uses transferred weights. The game composites head-bone views over the posed body neckline. Editing a Blender object alone does not regenerate the banks. Update the corresponding sculpt, material or groom generator before rebaking.

## Scale and material regressions

Skirt and Vest sheet calibration is applied once in `castFrame`, after the individual station or zone multiplier. The adult uses a thorax registration in its source rectangles. The world anchor stays on the projected leg plane, 37 source pixels below that registration. Rendering, the idle pointer bounds, the blood pool and the strike point all use the same conversion. Hex occupancy and the attack rules stay in world coordinates.

Metal arms and exposed throat use bind-space triangle ownership and the unlit UV material before any lit pixel test. Hips and legs also contribute to the foreground mask. This prevents a replacement head fringe from painting over visible lower-body triangles in folded poses.

For a matched comparison, set `BASE` to a private copy of the R12 game directory including assets, made from the integrated seven-zone baseline. Run the following after generating the rig and span intermediates. The browser checks use local files only.

```bash
"$PY" "$I/metal_check.py" "$BASE/engine/identity-data.js"
node tools/qa_metal.cjs "$BASE/index.html" "$PWD/index.html" "$O/lower.json" "$O"
node tools/qa_scale.cjs "$PWD/index.html" "$F"
node tools/scale_plate.cjs "$BASE/index.html" "$O" R12
node tools/scale_plate.cjs "$PWD/index.html" "$O" R13
```
