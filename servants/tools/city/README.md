# Vault City working details

## Story boundary

The [1998 strategy guide, Vault City map entries 10, 12 and 18–20](https://it.scribd.com/document/775841013/Fallout-2-Official-Strategies-Secrets-1998-text) describes Joshua awaiting sale at Servant Allocation. Corrections is a detention facility. A city day pass and permission to enter the Vault are separate. See also the [Vault City walkthrough](https://jansimek.github.io/fallout2-guide/walkthrough/vault-city/). These sources establish context only. They prescribe no uniform or universal pattern of confinement.

The Stacks, Second Auction, medical escort exception and these shift orders belong to this game's 2274 story. Lindner signs Lot 09 out to carry laundry tallies. Vance counts tags on return. The order covers the yard, Stacks and Courtyard barracks. It confers no Annex, underground or Inner City credentials. Other outer errands remain playable. The existing clock governs the story. Della is a security detainee in Cell B pending transfer. She keeps her original identity in both placements.

## Bindings

| Private source stem | Character | Place and role | Combat |
| --- | --- | --- | --- |
| PrimitiveFemale | Nadia | Courtyard barracks, laundry | Unarmed, flees when wounded |
| PrimitiveMale | Rico | Stacks, water carrier and lookout | Unarmed |
| LongHairJacket | Vex | Stacks, Bell runner at the shed | Shared pistol |
| Vault13Female | Mira | Courtyard freight lane, free caravan hand hauling Redding freight | Unarmed, flees when wounded |

The four source keys are technical identifiers. The game displays individual names. Only the player has a Vault 13 connection in this cast. Mira's source key remains stable for saved games. The bake applies olive workwear with an unmarked back in rest space, leaving the supplied mesh and material intact. She gives an optional pass hint and carries no required item. Routine interactions with these four use overhead lines. Vex opens dialogue for the choice to report the sabotaged relay. The two reference WebPs are for visual comparison only.

The 13-zone roster and gate bindings are recorded by `qa_city.cjs`. The Ridge and Cistern are included in the current district checks. Vest, Skirt and the other original actor sheets still have assignments. No additional Resident skin is registered in this snapshot. The audit covers the game's loaded banks and these four supplied models, without inferring what else may exist in a private library.

## Bake

Prepare the full-mesh motion inputs below before a full cast bake. For a motion-only rebuild, use just the Vault13Female instructions.

Run from `servants`. Set `BL` to Blender 4.4.3, `PY` to Python with NumPy, SciPy and Pillow, `MODELS` to the checked source copies named above and `R` to the existing male pipeline reference directory containing `profile_targets.json`. The shared prop module loads that file during import. Keep source meshes, reference images and scratch outside the checkout.

```sh
set -eu
umask 077
test -f "$O/FemaleRig.npz"
export TMPDIR="$O" PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
export PYTHONPATH="$PWD/tools/city:$PWD/tools/male:${PYTHONPATH:-}"
export R
g++ -std=c++17 -O3 -fPIC -shared tools/male/plates.cpp -o "$O/plates.so"
for m in PrimitiveMale PrimitiveFemale Vault13Female LongHairJacket
do
  "$BL" --factory-startup -b --disable-autoexec -t 2 "$MODELS/$m.blend" \
    --python-exit-code 1 -P "$PWD/tools/city/extract_city.py" -- "$m"
done
"$PY" tools/city/atlas_city.py bake
"$PY" tools/city/atlas_city.py register
"$PY" tools/city/atlas_city.py portraits
```

The generic rig and portraits use an unsaved decimated copy. The two full-mesh actions use the workflow below. The original UV coordinates and packed color map feed the shared CPU renderer. The caravan material is applied to the render copy before posing. The bake uses geometric normals and the game lights, with no source normal or roughness map pass. The Python rig solves legs against the ground, fits the upper limbs by connected sections and blends bone transforms with dual quaternions. The three generic sheets have 29 poses each and the freight-lane actor has 34, all in six directions with separate half-resolution shadows at a common pivot. Portraits use a second high-density render with the full albedo. These are NPC sequences. They have no player equipment or identity swaps.

## Vault13Female full-mesh motion

Run from `servants` with Blender 4.4.3, NumPy, SciPy, Pillow, FFmpeg and the city camera library. Set `S` to the checked sheet folder and `M` to the folder with the compressed model and digest. Use new, empty private directories outside Git for `F` (review) and `O` (scratch). Export these variables and `BL`, `PY` and `FFMPEG`. The source stays unchanged.

```sh
set -eu
umask 077
export TMPDIR="$O" PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
cp "$S"/Female_Human_Vault_13_*.webp "$S/SHA256SUMS" "$O/"
model=$(awk '{print $2}' "$M/Vault13Female.sha256")
zstd -dc "$M/$model.zst" > "$O/$model"
(cd "$O" && sha256sum -c SHA256SUMS && sha256sum -c "$M/Vault13Female.sha256")
g++ -std=c++17 -O3 -fPIC -shared tools/male/plates.cpp -o "$O/plates.so"
female_blender_stage() {
  "$BL" --factory-startup -b -t 2 --disable-autoexec "$O/$model" \
    --python-exit-code 1 -P "$PWD/tools/city/female_blender.py" -- "$1"
}
female_blender_stage export
"$PY" tools/city/female_motion.py
female_blender_stage animate
"$PY" tools/city/female_bake.py blue
"$PY" tools/city/female_contacts.py
"$PY" tools/city/atlas_city.py bake Vault13Female
"$PY" tools/city/atlas_city.py proof Vault13Female
"$PY" tools/city/female_review.py
```

For a punch-only update, export `FEMALE_PUNCH_BASE` pointing to the previous private folder containing `Original.webp` and `Original.json` before running the bake commands. The blue and workwear stages reuse their respective walk cells and shadows. Leave the variable unset for a full bake.

The punch uses a constant-length clavicle arc and separate rib and pelvic rotations. The upper arm carries part of the roll. Each thumb and the distal finger group have separate controls. Two sleeve helpers follow the upper arms during Punch and the chest during Walk to preserve the relaxed bind.

The editable master has separate Walk and Punch actions. Walk keys 1–8 form the loop, with an identical first key at frame 9. Punch keys 1–9 include right-hand contact at frame 4. The live motion uses the actual integer poses evaluated by Blender. Select an action in the Action Editor to inspect it. The private original-color WebP and JSON store the six headings NE, E, SE, SW, W and NW with separate shadow rectangles. Each rectangle gives x, y, width, height and the two ground-origin offsets.

The workwear stage updates the single character's atlas and its registration. It reuses the existing idle, hit and fall pixels. These remain required inputs from the checkout. The guide images are read only during comparison. The preview option `female_motion.py --study` accepts an optional reduced fitting copy from `extract_city.py -- Female`. The full-resolution bake always uses the checked source.

The static guides provide phase order. Walking advances by distance across consecutive AI steps. A stride is 1.76 source units at 153 pixels per unit before character scale. At standard size, a 0.28-second hex gives a cycle near 0.396 seconds. The shared enemy timeline since `2c5d6cf` uses a 0.26-second impact and 0.76-second completion for an unarmed attack. The fourth pose covers the impact tick, with five subsequent follow-through and recovery keys. Damage stays in the combat engine.

For offline verification run `node tools/city/qa_female.cjs index.html` and `node tools/city/qa_female.cjs "$F/Gate-Female-Private.html" "$F/Encounter.mp4"`. The six controlled encounters use the actual AI and force a nonlethal two-point hit to count damage events. The optional capture uses the game's own attack rolls.

## Tests

Set `O` and `TMPDIR` to a private scratch directory, `CHROME_BIN` to Chromium and `NODE_PATH` to the Playwright installation. `node tools/city/qa_city.cjs` checks all packed addresses, real marker handlers, AI, impact, loot, migration, map and walking gates. It uses deterministic impacts and controlled fixture positions. The `clip` argument records real approaches and marker clicks at 20 fps using `FFMPEG`. No audio is captured. Keep all test output outside Git.

The full `tools/qa_servants.cjs` suite also needs the repository's `build22/browser.cjs` and an external `GATE_PROOF` directory. Its isolated save, combat and auction setup uses restoration to position the player. Admission is exercised separately in the city suite and the Stacks descent uses the real hatch button. `node tools/qa_vault_deaths.cjs "$O/deaths"` checks the preserved Vault combat animations.
